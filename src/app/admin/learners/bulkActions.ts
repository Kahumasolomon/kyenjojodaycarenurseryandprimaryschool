"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function bulkPromoteAction(learnerIds: string[], targetClass: string) {
  await requireAdmin();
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

  revalidatePath("/admin/learners");
}

export async function bulkTransferAction(learnerIds: string[]) {
  await requireAdmin();
  if (!learnerIds.length) return;

  await prisma.learnerProfile.updateMany({
    where: { id: { in: learnerIds } },
    data: { status: "TRANSFERRED" },
  });

  revalidatePath("/admin/learners");
}

export async function bulkDeleteAction(learnerIds: string[]) {
  await requireAdmin();
  if (!learnerIds.length) return;

  await prisma.learnerProfile.deleteMany({
    where: { id: { in: learnerIds } },
  });

  revalidatePath("/admin/learners");
}