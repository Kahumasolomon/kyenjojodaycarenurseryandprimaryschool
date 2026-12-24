"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hasCompleteTermThreeMarks } from "@/lib/academic-terms";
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
  const year = await prisma.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) redirect("/teacher/learners?error=no-current-year");
  const term = await prisma.academicTerm.findUnique({
    where: { academicYearId_termNumber: { academicYearId: year.id, termNumber: 3 } },
  });
  if (!term || term.status !== "ACTIVE") redirect("/teacher/learners?error=term-three-not-active");
  const complete = await hasCompleteTermThreeMarks(year.id, classLevel, stream);
  if (!complete) redirect("/teacher/learners?error=results-incomplete");

  try {
    await prisma.classTermResultSubmission.create({
      data: { academicTermId: term.id, classLevel, stream: stream || "", submittedByTeacherId: teacher.id },
    });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") redirect("/teacher/learners?error=results-already-submitted");
    throw error;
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
  redirect("/teacher/learners?classLevel=" + encodeURIComponent(classLevel) + "&stream=" + encodeURIComponent(stream || "") + "&scope=class&saved=results-submitted");
}
