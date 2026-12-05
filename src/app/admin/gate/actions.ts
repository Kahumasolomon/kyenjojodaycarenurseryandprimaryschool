"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type GateState = { error: string | null; success: boolean; message: string | null };

export async function scanGateAction(_prev: GateState, formData: FormData): Promise<GateState> {
  const user = await requireAdmin();
  
  const tokenOrAdm = String(formData.get("token") || "").trim();
  const type = String(formData.get("type") || "ARRIVAL"); // ARRIVAL or DEPARTURE

  if (!tokenOrAdm) return { error: "Please enter a code.", success: false, message: null };

  // Find learner by QR Token OR Admission Number
  const learner = await prisma.learnerProfile.findFirst({
    where: {
      OR: [
        { qrToken: tokenOrAdm },
        { admissionNo: tokenOrAdm }
      ]
    }
  });

  if (!learner) {
    return { error: "Learner not found. Invalid QR code or Admission Number.", success: false, message: null };
  }

  try {
    await prisma.gateLog.create({
      data: {
        learnerId: learner.id,
        type: type,
        loggedBy: user.id
      }
    });

    const time = new Date().toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' });
    return { 
      error: null, 
      success: true, 
      message: `${learner.firstName} ${learner.lastName} marked as ${type} at ${time}.` 
    };
  } catch (error) {
    return { error: "Database error while logging scan.", success: false, message: null };
  }
}