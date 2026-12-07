"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function promoteLearnersAction(formData: FormData) {
  await requireAdmin();
  const learnerIds = formData.getAll("learnerIds") as string[];
  const targetClass = String(formData.get("targetClass") || "");

  if (!learnerIds.length || !targetClass) return;

  if (targetClass === "GRADUATE") {
    await prisma.learnerProfile.updateMany({
      where: { id: { in: learnerIds } },
      data: { status: "GRADUATED" },
    });
  } else {
    await prisma.learnerProfile.updateMany({
      where: { id: { in: learnerIds } },
      data: { classLevel: targetClass, status: "ACTIVE" },
    });
  }

  revalidatePath("/admin/promotions");
  revalidatePath("/admin/learners");
}