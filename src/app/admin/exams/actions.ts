"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { verifyPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type ExamState = { error: string | null; success: boolean };

function value(data: FormData, key: string) {
  return String(data.get(key) || "").trim();
}

function refreshSetup() {
  revalidatePath("/admin/exams");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher");
}

export async function createSubjectAction(_prev: ExamState, formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const name = value(formData, "name");
  const code = value(formData, "code");
  if (!name) return { error: "Subject name is required.", success: false };
  try {
    await prisma.subject.create({ data: { name, code: code || null } });
  } catch {
    return { error: "A subject with that name or code already exists.", success: false };
  }
  refreshSetup();
  return { error: null, success: true };
}

export async function updateSubjectAction(formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const id = value(formData, "id");
  const name = value(formData, "name");
  const code = value(formData, "code");
  if (!id || !name) return { error: "Subject name is required.", success: false };
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.subject.findUnique({ where: { id }, select: { name: true } });
      if (!existing) throw new Error("Subject not found");
      await tx.subject.update({ where: { id }, data: { name, code: code || null } });
      if (existing.name !== name) {
        await Promise.all([
          tx.timetable.updateMany({ where: { subject: existing.name }, data: { subject: name } }),
          tx.homework.updateMany({ where: { subject: existing.name }, data: { subject: name } }),
          tx.learningMaterial.updateMany({ where: { subject: existing.name }, data: { subject: name } }),
        ]);
      }
    });
  } catch {
    return { error: "Could not update subject. Check that its name and code are not already in use.", success: false };
  }
  refreshSetup();
  return { error: null, success: true };
}

export async function deleteSubjectAction(formData: FormData): Promise<ExamState> {
  const admin = await requireAdmin();
  const id = value(formData, "id");
  const password = String(formData.get("password") || "");
  if (!id || !password) return { error: "Enter your administrator password to continue.", success: false };

  const account = await prisma.user.findUnique({ where: { id: admin.id }, select: { passwordHash: true, role: true, status: true } });
  if (!account || account.role !== "ADMIN" || account.status !== "ACTIVE" || !(await verifyPassword(password, account.passwordHash))) {
    return { error: "The administrator password is incorrect.", success: false };
  }

  const subject = await prisma.subject.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!subject) return { error: "This subject no longer exists. Refresh the page and try again.", success: false };

  const [classes, teachers, marks, attendance, timetable, homework, materials] = await Promise.all([
    prisma.classSubject.count({ where: { subjectId: id } }),
    prisma.teacherSubjectAssignment.count({ where: { subjectId: id } }),
    prisma.mark.count({ where: { subjectId: id } }),
    prisma.subjectAttendanceSession.count({ where: { subjectId: id } }),
    prisma.timetable.count({ where: { subject: subject.name } }),
    prisma.homework.count({ where: { subject: subject.name } }),
    prisma.learningMaterial.count({ where: { subject: subject.name } }),
  ]);
  const linked = classes + teachers + marks + attendance + timetable + homework + materials;
  if (linked > 0) {
    return { error: "This subject is in use and cannot be permanently deleted. Remove or reassign its class, teacher, timetable and learning links first. Existing marks and attendance are protected.", success: false };
  }

  try {
    await prisma.subject.delete({ where: { id } });
  } catch {
    return { error: "The subject could not be deleted because another school record still uses it.", success: false };
  }
  refreshSetup();
  return { error: null, success: true };
}

export async function createClassAssessmentAction(_prev: ExamState, formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const name = value(formData, "name");
  const academicTermId = value(formData, "academicTermId");
  const classLevel = value(formData, "classLevel");
  if (!["Beginning of Term", "Mid-Term", "End of Term"].includes(name) || !academicTermId || !classLevel) {
    return { error: "Choose a class, assessment type and academic term.", success: false };
  }
  const [academicTerm, allocations] = await Promise.all([
    prisma.academicTerm.findUnique({ where: { id: academicTermId }, include: { academicYear: { select: { name: true, startDate: true } } } }),
    prisma.classSubject.findMany({ where: { classLevel }, select: { subjectId: true } }),
  ]);
  const year = academicTerm?.academicYear.startDate?.getUTCFullYear() ?? Number(academicTerm?.academicYear.name.split("/")[0]);
  if (!academicTerm || !Number.isInteger(year)) return { error: "Choose a valid academic year and term.", success: false };
  if (!allocations.length) return { error: "This class has no allocated subjects. Allocate its subjects first.", success: false };
  const subjectIds = allocations.map((item) => item.subjectId);
  try {
    const existing = await prisma.exam.findMany({ where: { name, academicTermId, classLevel, subjectId: { in: subjectIds }, stream: "" }, select: { subjectId: true } });
    const existingIds = new Set(existing.map((item) => item.subjectId));
    const missing = subjectIds.filter((subjectId) => !existingIds.has(subjectId));
    if (missing.length) {
      await prisma.exam.createMany({
        data: missing.map((subjectId) => ({ name, term: academicTerm.name, year, academicTermId, classLevel, subjectId, stream: "" })),
        skipDuplicates: true,
      });
    }
  } catch {
    return { error: "The assessment could not be created. Refresh and check whether it already exists.", success: false };
  }
  revalidatePath("/admin/exams");
  revalidatePath("/teacher/marks");
  revalidatePath("/teacher/report-cards");
  return { error: null, success: true };
}

export async function createExamAction(_prev: ExamState, formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const name = value(formData, "name");
  const academicTermId = value(formData, "academicTermId");
  const classLevel = value(formData, "classLevel");
  const subjectId = value(formData, "subjectId");
  const stream = value(formData, "stream");
  if (!["Beginning of Term", "Mid-Term", "End of Term"].includes(name) || !academicTermId || !classLevel || !subjectId) {
    return { error: "Choose a class, subject, exam type and academic term.", success: false };
  }
  const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, include: { academicYear: { select: { name: true, startDate: true } } } });
  const year = academicTerm?.academicYear.startDate?.getUTCFullYear() ?? Number(academicTerm?.academicYear.name.split("/")[0]);
  if (!academicTerm || !Number.isInteger(year)) return { error: "Choose a valid academic year and term.", success: false };
  const term = academicTerm.name;
  const allocation = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!allocation) return { error: "That subject is not allocated to the selected class.", success: false };
  const duplicate = await prisma.exam.findFirst({ where: { name, academicTermId, classLevel, subjectId, stream } });
  if (duplicate) return { error: "This assessment already exists for that class, subject and term.", success: false };
  try {
    await prisma.exam.create({ data: { name, term, year, academicTermId, classLevel, subjectId, stream } });
  } catch {
    return { error: "Could not create this exam.", success: false };
  }
  revalidatePath("/admin/exams");
  return { error: null, success: true };
}

export async function updateExamAction(formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const id = value(formData, "id");
  const name = value(formData, "name");
  const academicTermId = value(formData, "academicTermId");
  const classLevel = value(formData, "classLevel");
  const subjectId = value(formData, "subjectId");
  const stream = value(formData, "stream");
  if (!id || !["Beginning of Term", "Mid-Term", "End of Term"].includes(name) || !academicTermId || !classLevel || !subjectId) {
    return { error: "Choose a class, subject, exam type and academic term.", success: false };
  }
  const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, include: { academicYear: { select: { name: true, startDate: true } } } });
  const year = academicTerm?.academicYear.startDate?.getUTCFullYear() ?? Number(academicTerm?.academicYear.name.split("/")[0]);
  if (!academicTerm || !Number.isInteger(year)) return { error: "Choose a valid academic year and term.", success: false };
  const term = academicTerm.name;
  const existingExam = await prisma.exam.findUnique({
    where: { id },
    select: { name: true, academicTermId: true, classLevel: true, subjectId: true, stream: true, _count: { select: { marks: true } } },
  });
  if (!existingExam) return { error: "This exam no longer exists.", success: false };
  if (existingExam._count.marks > 0 && (
    existingExam.name !== name || existingExam.academicTermId !== academicTermId ||
    existingExam.classLevel !== classLevel || existingExam.subjectId !== subjectId ||
    existingExam.stream !== stream
  )) return { error: "Assessment type, class, subject, stream and academic term cannot be changed after marks have been entered. Create a new assessment instead.", success: false };
  const allocation = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!allocation) return { error: "That subject is not allocated to the selected class.", success: false };
  try {
    await prisma.exam.update({ where: { id }, data: { name, term, year, academicTermId, classLevel, subjectId, stream } });
  } catch {
    return { error: "Could not update this exam.", success: false };
  }
  revalidatePath("/admin/exams");
  return { error: null, success: true };
}

export async function deleteExamAction(formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return { error: "Exam not found.", success: false };
  const marks = await prisma.mark.count({ where: { examId: id } });
  if (marks > 0) return { error: "This exam already has learner marks. It cannot be deleted because that would remove assessment history.", success: false };
  try {
    await prisma.exam.delete({ where: { id } });
  } catch {
    return { error: "Could not delete this exam. Refresh and try again.", success: false };
  }
  revalidatePath("/admin/exams");
  return { error: null, success: true };
}


export async function updateMarkAsAdminAction(formData: FormData): Promise<ExamState> {
  const admin = await requireAdmin();
  const markId = value(formData, "markId");
  const score = Number(value(formData, "score"));
  if (!markId || !Number.isInteger(score) || score < 0 || score > 100) {
    return { error: "Enter a valid mark from 0 to 100.", success: false };
  }
  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { learner: { select: { firstName: true, lastName: true, classLevel: true } }, subject: { select: { name: true } }, exam: { select: { name: true, term: true, year: true } } },
  });
  if (!mark) return { error: "This mark no longer exists.", success: false };

  await prisma.$transaction(async (tx) => {
    await tx.mark.update({
      where: { id: mark.id },
      data: {
        score,
        approvalStatus: "APPROVED",
        reviewedAt: new Date(),
        reviewedByUserId: admin.id,
        reviewNote: "Updated directly by Admin.",
      },
    });
    await tx.markChangeRequest.updateMany({
      where: { markId: mark.id, status: "PENDING" },
      data: { status: "DECLINED", reviewedAt: new Date(), reviewedByUserId: admin.id, reviewNote: "Superseded by a direct Admin update." },
    });
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "MARK_ADMIN_EDIT",
        details: JSON.stringify({
          markId: mark.id, learnerId: mark.learnerId, learner: mark.learner.firstName + " " + mark.learner.lastName,
          classLevel: mark.learner.classLevel, subject: mark.subject.name, exam: mark.exam.name,
          oldScore: mark.score, newScore: score,
        }),
      },
    });
  });

  revalidatePath("/admin/exams/marks");
  revalidatePath("/teacher/marks");
  revalidatePath("/teacher/report-cards");
  return { error: null, success: true };
}
