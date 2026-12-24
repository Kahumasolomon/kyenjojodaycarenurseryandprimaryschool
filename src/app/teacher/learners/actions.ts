"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hasCompleteTermThreeMarks, getCurrentAcademicTerm } from "@/lib/academic-terms";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function submitClassTermResultsAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher?.classTeacherAssignment || teacher.isHeadTeacher) redirect("/login");

  const { classLevel, stream } = teacher.classTeacherAssignment;
  const registerUrl = "/teacher/learners?classLevel=" + encodeURIComponent(classLevel) + "&stream=" + encodeURIComponent(stream || "") + "&scope=class";
  const year = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) redirect(registerUrl + "&error=no-current-year");
  const currentTerm = await getCurrentAcademicTerm(year.id);
  const term = await prisma.academicTerm.findUnique({
    where: { academicYearId_termNumber: { academicYearId: year.id, termNumber: 3 } },
  });
  if (!term || !currentTerm || currentTerm.termNumber !== 3 || currentTerm.effectiveStatus !== "ACTIVE" || term.status === "COMPLETED") {
    redirect(registerUrl + "&error=term-three-not-active");
  }
  const complete = await hasCompleteTermThreeMarks(year.id, classLevel, stream);
  if (!complete) redirect(registerUrl + "&error=results-incomplete");

  try {
    await prisma.classTermResultSubmission.upsert({
      where: { academicTermId_classLevel_stream: { academicTermId: term.id, classLevel, stream: stream || "" } },
      update: { submittedByTeacherId: teacher.id, submittedAt: new Date() },
      create: { academicTermId: term.id, classLevel, stream: stream || "", submittedByTeacherId: teacher.id },
    });
  } catch (error) {
    console.error("Could not submit class term results", error);
    redirect(registerUrl + "&error=results-submit-failed");
  }
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "CLASS_TERM_RESULTS_SUBMITTED",
      details: JSON.stringify({ academicYearId: year.id, termId: term.id, classLevel, stream: stream || "" }),
    },
  });
  revalidatePath("/teacher/learners");
  revalidatePath("/teacher/progressions");
  revalidatePath("/admin/settings/academic-years");
  redirect(registerUrl + "&saved=results-submitted");
}
