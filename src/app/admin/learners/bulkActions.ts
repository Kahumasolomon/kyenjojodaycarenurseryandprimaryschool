"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function bulkPromoteAction(learnerIds: string[], targetClass: string) {
  await requireAdmin();
  if (!learnerIds.length || !targetClass) return;

  const currentYear = new Date().getFullYear().toString();
  
  // Ensure the Academic Year exists
  let academicYear = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
  if (!academicYear) {
    academicYear = await prisma.academicYear.create({ data: { name: currentYear, isCurrent: true } });
  }

  const learners = await prisma.learnerProfile.findMany({ where: { id: { in: learnerIds } } });

  for (const l of learners) {
    // 1. Snapshot their current class into the History Table
    await prisma.enrollment.upsert({
      where: { learnerId_academicYearId: { learnerId: l.id, academicYearId: academicYear.id } },
      update: { classLevel: l.classLevel, stream: l.stream },
      create: { learnerId: l.id, academicYearId: academicYear.id, classLevel: l.classLevel, stream: l.stream }
    });
  }

  // 2. Update their current profile to the new class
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
  await prisma.learnerProfile.updateMany({ where: { id: { in: learnerIds } }, data: { status: "TRANSFERRED" } });
  revalidatePath("/admin/learners");
}

export async function bulkStatusAction(learnerIds: string[], status: string) {
  await requireAdmin();
  if (!learnerIds.length || !status) return;
  await prisma.learnerProfile.updateMany({ where: { id: { in: learnerIds } }, data: { status } });
  revalidatePath("/admin/learners");
}

export async function bulkDeleteAction(learnerIds: string[]) {
  await requireAdmin();
  if (!learnerIds.length) return;
  await prisma.learnerProfile.deleteMany({ where: { id: { in: learnerIds } } });
  revalidatePath("/admin/learners");
}