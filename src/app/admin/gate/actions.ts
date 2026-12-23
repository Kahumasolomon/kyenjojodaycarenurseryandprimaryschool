"use server";

import { prisma } from "@/lib/db";
import { requireGateAccess } from "@/lib/session";
import { sendNotificationToGuardians } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export type GateState = { error: string | null; success: boolean; message: string | null };

function kampalaDayBounds(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const start = new Date(Date.UTC(part("year"), part("month") - 1, part("day")) - 3 * 60 * 60 * 1000);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function scanGateAction(_prev: GateState, formData: FormData): Promise<GateState> {
  const user = await requireGateAccess();
  const admissionNo = String(formData.get("token") || "").trim().toUpperCase();
  const type = String(formData.get("type") || "ARRIVAL");
  const collectorName = String(formData.get("collectorName") || "").trim();
  const vehiclePlate = String(formData.get("vehiclePlate") || "").trim();

  if (!["ARRIVAL", "DEPARTURE"].includes(type)) return { error: "Please choose a valid gate action.", success: false, message: null };
  if (!admissionNo) return { error: "Enter or scan a learner Admission Number.", success: false, message: null };

  const learner = await prisma.learnerProfile.findUnique({ where: { admissionNo } });
  if (!learner) return { error: "No active learner matches that Admission Number. Check the number and try again.", success: false, message: null };
  if (learner.status !== "ACTIVE") {
    return { error: "This learner is not currently active. Please contact the school office before proceeding.", success: false, message: null };
  }

  let collectorId: string | null = null;
  if (type === "DEPARTURE") {
    if (!collectorName) return { error: "Enter the authorised collector’s name before recording departure.", success: false, message: null };
    const authorised = await prisma.learnerCollector.findFirst({
      where: { learnerId: learner.id, collector: { name: { equals: collectorName, mode: "insensitive" } } },
      select: { collectorId: true }
    });
    if (!authorised) return { error: "Collection not authorised. Do not release the learner; contact the school office.", success: false, message: null };
    collectorId = authorised.collectorId;
  }

  try {
    const now = new Date();
    const { start, end } = kampalaDayBounds(now);
    const outcome = await prisma.$transaction(async (tx) => {
      const latestToday = await tx.gateLog.findFirst({
        where: { learnerId: learner.id, timestamp: { gte: start, lt: end } },
        orderBy: { timestamp: "desc" },
        select: { type: true },
      });

      if (type === "ARRIVAL" && latestToday?.type === "ARRIVAL") {
        return "ARRIVAL_WITHOUT_DEPARTURE" as const;
      }
      if (type === "DEPARTURE" && latestToday?.type !== "ARRIVAL") {
        return "NO_OPEN_ARRIVAL" as const;
      }

      await tx.gateLog.create({
        data: { learnerId: learner.id, type, loggedBy: user.id, collectorId, vehiclePlate: vehiclePlate || null }
      });
      return "RECORDED" as const;
    }, { isolationLevel: "Serializable" });

    if (outcome === "ARRIVAL_WITHOUT_DEPARTURE") {
      return {
        error: null,
        success: false,
        message: "WARNING: An arrival is already recorded today, but no departure is on file. The learner may have left and returned without a recorded departure. No new arrival has been recorded. Please verify with the school office.",
      };
    }
    if (outcome === "NO_OPEN_ARRIVAL") {
      return {
        error: null,
        success: false,
        message: "No arrival is recorded for this learner today, or a departure has already been recorded. No second departure has been saved. Please check with the school office.",
      };
    }

    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kampala" });
    if (type === "ARRIVAL") {
      await sendNotificationToGuardians(learner.id, "Gate Arrival", `Your child arrived at school at ${time}.`);
    } else {
      await sendNotificationToGuardians(learner.id, "Gate Departure", `Your child departed at ${time} with the authorised collector.`);
    }
    revalidatePath("/admin/gate");
    return { error: null, success: true, message: type === "ARRIVAL" ? "Arrival recorded successfully." : "Departure recorded successfully." };
  } catch {
    return { error: "We couldn’t save this gate record. Please try again or contact the school office.", success: false, message: null };
  }
}
