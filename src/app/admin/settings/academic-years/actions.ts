"use server";

import { prisma } from "@/lib/db";
import { requireAdmin, getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { hasCompleteTermThreeMarks } from "@/lib/academic-terms";
import { revalidatePath } from "next/cache";

export async function createYearAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  try {
    await prisma.academicYear.create({ data: { name, isCurrent: false, terms: { create: [1, 2, 3].map((termNumber) => ({ termNumber, name: `Term ${termNumber}` })) } } });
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


export async function updateAcademicTermAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const teacher = user.role === "TEACHER"
    ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } })
    : null;
  if (user.role !== "ADMIN" && !teacher?.isHeadTeacher) redirect("/login");

  const termId = String(formData.get("termId") || "");
  const status = String(formData.get("status") || "");
  const startRaw = String(formData.get("startDate") || "");
  const endRaw = String(formData.get("endDate") || "");
  if (!termId || !["UPCOMING", "ACTIVE", "COMPLETED"].includes(status)) redirect("/admin/settings/academic-years?error=invalid-term");
  const startDate = startRaw ? new Date(startRaw + "T00:00:00.000Z") : null;
  const endDate = endRaw ? new Date(endRaw + "T23:59:59.999Z") : null;
  if ((startDate && Number.isNaN(startDate.getTime())) || (endDate && Number.isNaN(endDate.getTime())) || (startDate && endDate && startDate > endDate)) redirect("/admin/settings/academic-years?error=invalid-dates");
  if ((status === "ACTIVE" || status === "COMPLETED") && (!startDate || !endDate)) redirect("/admin/settings/academic-years?error=dates-required");

  const term = await prisma.academicTerm.findUnique({ where: { id: termId } });
  if (!term) redirect("/admin/settings/academic-years?error=term-not-found");
  if (term.status === "COMPLETED" && status !== "COMPLETED") redirect("/admin/settings/academic-years?error=completed-term-locked");
  if (status === "COMPLETED" && term.status !== "ACTIVE" && term.status !== "COMPLETED") redirect("/admin/settings/academic-years?error=activate-before-completing");
  if ((status === "ACTIVE" || status === "COMPLETED") && term.termNumber > 1) {
    const earlier = await prisma.academicTerm.findMany({ where: { academicYearId: term.academicYearId, termNumber: { lt: term.termNumber } } });
    if (earlier.some((item) => item.status !== "COMPLETED")) redirect("/admin/settings/academic-years?error=complete-previous-terms");
  }
  if (status === "COMPLETED" && term.termNumber === 3) {
    const assignments = await prisma.classTeacherAssignment.findMany({ select: { classLevel: true, stream: true } });
    const activeClasses = await prisma.learnerProfile.findMany({ where: { status: "ACTIVE" }, distinct: ["classLevel"], select: { classLevel: true } });
    const required = assignments.filter((assignment) => activeClasses.some((item) => item.classLevel === assignment.classLevel));
    for (const assignment of required) {
      const count = await prisma.learnerProfile.count({ where: { status: "ACTIVE", classLevel: assignment.classLevel, ...(assignment.stream ? { stream: assignment.stream } : {}) } });
      if (!count) continue;
      const submitted = await prisma.classTermResultSubmission.findUnique({
        where: { academicTermId_classLevel_stream: { academicTermId: term.id, classLevel: assignment.classLevel, stream: assignment.stream || "" } },
        select: { id: true },
      });
      if (!submitted || !(await hasCompleteTermThreeMarks(term.academicYearId, assignment.classLevel, assignment.stream))) redirect("/admin/settings/academic-years?error=class-results-pending");
    }
  }
  await prisma.$transaction(async (tx) => {
    if (status === "ACTIVE") await tx.academicTerm.updateMany({ where: { academicYearId: term.academicYearId, status: "ACTIVE", id: { not: term.id } }, data: { status: "UPCOMING" } });
    await tx.academicTerm.update({ where: { id: term.id }, data: {
      startDate, endDate, status: status as "UPCOMING" | "ACTIVE" | "COMPLETED",
      completedAt: status === "COMPLETED" ? (term.completedAt || new Date()) : null,
      completedByUserId: status === "COMPLETED" ? (term.completedByUserId || user.id) : null,
    } });
  });
  revalidatePath("/admin/settings/academic-years");
  revalidatePath("/teacher/learners");
  revalidatePath("/teacher/progressions");
  revalidatePath("/admin/progressions");
}
