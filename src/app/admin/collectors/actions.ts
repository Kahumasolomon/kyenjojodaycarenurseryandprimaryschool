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
  const learnerIds = formData.getAll("learnerIds") as string[];

  if (!name) return { error: "Collector name is required.", success: false };

  try {
    await prisma.collector.create({
      data: {
        name,
        relationship: relationship || null,
        phone: phone || null,
        learners: {
          create: learnerIds.map(id => ({ learnerId: id }))
        }
      }
    });
  } catch (error: any) {
    return { error: "Could not save collector.", success: false };
  }

  revalidatePath("/admin/collectors");
  return { error: null, success: true };
}

export async function deleteCollectorAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.collector.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/collectors");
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
