"use server";

import { prisma } from "@/lib/db";
import { requireGateAccess } from "@/lib/session";
import { sendNotificationToGuardians } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export type GateState = { error: string | null; success: boolean; message: string | null };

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
    await prisma.gateLog.create({
      data: { learnerId: learner.id, type, loggedBy: user.id, collectorId, vehiclePlate: vehiclePlate || null }
    });
    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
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
