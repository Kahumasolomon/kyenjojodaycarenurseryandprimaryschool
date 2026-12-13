"use server";

import { prisma } from "@/lib/db";
import { requireGateAccess } from "@/lib/session";
import { sendNotificationToGuardians } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export type GateState = { error: string | null; success: boolean; message: string | null };

export async function scanGateAction(_prev: GateState, formData: FormData): Promise<GateState> {
  const user = await requireGateAccess();
  
  const tokenOrAdm = String(formData.get("token") || "").trim();
  const type = String(formData.get("type") || "ARRIVAL");
  const collectorName = String(formData.get("collectorName") || "").trim();
  const vehiclePlate = String(formData.get("vehiclePlate") || "").trim();

  if (!["ARRIVAL", "DEPARTURE"].includes(type)) return { error: "Invalid gate action.", success: false, message: null };
  if (!tokenOrAdm) return { error: "Please enter a code.", success: false, message: null };

  const learner = await prisma.learnerProfile.findFirst({
    where: { OR: [{ qrToken: tokenOrAdm }, { admissionNo: tokenOrAdm }] }
  });

  if (!learner) return { error: "Learner not found. Invalid QR code or Admission Number.", success: false, message: null };

  // --- SECURITY CHECK: BLOCK NON-ACTIVE LEARNERS ---
  if (learner.status !== "ACTIVE") {
    return { 
      error: `SECURITY ALERT: ${learner.firstName} is currently ${learner.status}. Entry is DENIED.`, 
      success: false, 
      message: null 
    };
  }

  let collectorId = null;

  if (type === "DEPARTURE") {
    if (!collectorName) return { error: "Collector name is required for departure.", success: false, message: null };

    const authorized = await prisma.learnerCollector.findFirst({
      where: { learnerId: learner.id, collector: { name: { equals: collectorName, mode: 'insensitive' } } },
      include: { collector: true }
    });

    if (!authorized) {
      return { error: `SECURITY BLOCK: ${collectorName} is NOT authorized to collect ${learner.firstName}. Do not release the child.`, success: false, message: null };
    }
    collectorId = authorized.collectorId;
  }

  try {
    await prisma.gateLog.create({
      data: { learnerId: learner.id, type: type, loggedBy: user.id, collectorId: collectorId, vehiclePlate: vehiclePlate || null }
    });

    const time = new Date().toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' });
    if (type === "ARRIVAL") {
      await sendNotificationToGuardians(learner.id, "Gate Arrival", `${learner.firstName} arrived at school at ${time}.`, "/parent");
    } else {
      await sendNotificationToGuardians(learner.id, "Gate Departure", `${learner.firstName} departed at ${time} with ${collectorName}.`, "/parent");
    }

    const collectorMsg = type === "DEPARTURE" ? ` to ${collectorName}` : "";
    return { error: null, success: true, message: `${learner.firstName} ${learner.lastName} marked as ${type}${collectorMsg} at ${time}.` };
  } catch (error) {
    return { error: "Database error while logging scan.", success: false, message: null };
  }
}