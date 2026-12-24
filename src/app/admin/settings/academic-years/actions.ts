"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function createYearAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  try {
    await prisma.academicYear.create({ data: { name, isCurrent: false } });
  } catch (error) {
    console.error("Failed to create year", error);
  }
  revalidatePath("/admin/settings/academic-years");
}

export async function setCurrentYearAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return;

  try {
    await prisma.$transaction(async (tx) => {
      const targetYear = await tx.academicYear.findUnique({ where: { id } });
      if (!targetYear) throw new Error("Academic year not found");
      const previousYear = await tx.academicYear.findFirst({ where: { isCurrent: true } });

      // Preserve the outgoing year's class/stream snapshot before switching.
      if (previousYear && previousYear.id !== targetYear.id) {
        const activeLearners = await tx.learnerProfile.findMany({
          where: { status: "ACTIVE" },
          select: { id: true, classLevel: true, stream: true },
        });
        for (const learner of activeLearners) {
          await tx.enrollment.upsert({
            where: { learnerId_academicYearId: { learnerId: learner.id, academicYearId: previousYear.id } },
            update: { classLevel: learner.classLevel, stream: learner.stream, status: "ACTIVE" },
            create: { learnerId: learner.id, academicYearId: previousYear.id, classLevel: learner.classLevel, stream: learner.stream, status: "ACTIVE" },
          });
        }
      }

      await tx.academicYear.updateMany({ data: { isCurrent: false } });
      await tx.academicYear.update({ where: { id }, data: { isCurrent: true } });

      // Apply only approved enrolments for the incoming year; do not invent
      // a promotion/repeating decision for learners without an enrolment.
      const incomingEnrollments = await tx.enrollment.findMany({
        where: { academicYearId: id },
        select: { learnerId: true, classLevel: true, stream: true, status: true },
      });
      for (const enrollment of incomingEnrollments) {
        await tx.learnerProfile.update({
          where: { id: enrollment.learnerId },
          data: { classLevel: enrollment.classLevel, stream: enrollment.stream, status: enrollment.status },
        });
      }
    });
  } catch (error) {
    console.error("Failed to set current year", error);
  }
  revalidatePath("/admin/settings/academic-years");
  revalidatePath("/admin/learners");
  revalidatePath("/admin/progressions");
  revalidatePath("/teacher/progressions");
  revalidatePath("/parent/progressions");
}
