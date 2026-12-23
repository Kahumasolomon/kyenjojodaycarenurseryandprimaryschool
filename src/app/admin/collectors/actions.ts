"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type CollectorState = { error: string | null; success: boolean };

export async function createCollectorAction(_prev: CollectorState, formData: FormData): Promise<CollectorState> {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const learnerIds = [...new Set(formData.getAll("learnerIds").map(String).filter(Boolean))];

  if (!name) return { error: "Collector name is required.", success: false };

  try {
    await prisma.collector.create({
      data: {
        name,
        relationship: relationship || null,
        phone: phone || null,
        learners: { create: learnerIds.map(learnerId => ({ learnerId })) },
      },
    });
  } catch {
    return { error: "Could not save collector. Check the learner selections and try again.", success: false };
  }

  revalidatePath("/admin/collectors");
  return { error: null, success: true };
}

export async function updateCollectorAction(_prev: CollectorState, formData: FormData): Promise<CollectorState> {
  await requireAdmin();

  const id = String(formData.get("id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const learnerIds = [...new Set(formData.getAll("learnerIds").map(String).filter(Boolean))];

  if (!id || !name) return { error: "Collector name is required.", success: false };

  try {
    await prisma.collector.update({
      where: { id },
      data: {
        name,
        relationship: relationship || null,
        phone: phone || null,
        learners: {
          deleteMany: {},
          create: learnerIds.map(learnerId => ({ learnerId })),
        },
      },
    });
  } catch {
    return { error: "Could not update collector. Check the learner selections and try again.", success: false };
  }

  revalidatePath("/admin/collectors");
  revalidatePath("/admin/gate");
  revalidatePath("/gatekeeper");
  return { error: null, success: true };
}

export async function deleteCollectorAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "").trim();
  if (!id) throw new Error("Collector ID is required.");

  // The collector and its learner links are removed. Historical gate logs remain;
  // their optional collector reference is set to null by the database relation.
  await prisma.collector.delete({ where: { id } });

  revalidatePath("/admin/collectors");
  revalidatePath("/admin/gate");
  revalidatePath("/gatekeeper");
}

export async function updateSelfDeparturePermissionAction(formData: FormData) {
  await requireAdmin();

  const learnerId = String(formData.get("learnerId") || "").trim();
  const approvedValue = String(formData.get("approved") || "");
  if (!learnerId || !["true", "false"].includes(approvedValue)) {
    throw new Error("Invalid learner permission request.");
  }

  await prisma.learnerProfile.update({
    where: { id: learnerId },
    data: { canGoHomeAlone: approvedValue === "true" },
  });

  revalidatePath("/admin/collectors");
  revalidatePath("/admin/gate");
  revalidatePath("/gatekeeper");
}
