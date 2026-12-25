"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { verifyPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function saveClassSubjectsAction(classLevel: string, subjectIds: string[]): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();
  if (!classLevel) return { success: false };
  try {
    const valid = await prisma.subject.findMany({ where: { id: { in: subjectIds } }, select: { id: true } });
    if (valid.length !== subjectIds.length) return { success: false };
    const current = await prisma.classSubject.findMany({ where: { classLevel }, select: { subjectId: true } });
    const removedIds = current.map((item) => item.subjectId).filter((id) => !subjectIds.includes(id));
    if (removedIds.length) {
      const historicalMarks = await prisma.mark.count({
        where: { subjectId: { in: removedIds }, exam: { classLevel } },
      });
      if (historicalMarks > 0) {
        return { success: false, error: "One or more removed subjects already have learner marks. Keep those subjects allocated so historical reports remain complete; you can remove the teacher assignment separately." };
      }
    }
    await prisma.$transaction(async tx => {
      if (removedIds.length) {
        await tx.exam.deleteMany({ where: { classLevel, subjectId: { in: removedIds }, marks: { none: {} } } });
        await tx.teacherSubjectAssignment.deleteMany({ where: { classLevel, subjectId: { in: removedIds } } });
      }
      await tx.classSubject.deleteMany({ where: { classLevel } });
      if (subjectIds.length) await tx.classSubject.createMany({ data: subjectIds.map(subjectId => ({ classLevel, subjectId })) });
    });
  } catch (error) {
    console.error("Failed to save class subjects", error);
    return { success: false };
  }
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher");
  return { success: true };
}

export async function createMasterSubjectAction(nameInput: string, codeInput: string): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();
  const name = nameInput.trim();
  const code = codeInput.trim();
  if (!name) return { success: false, error: "Enter a subject name." };
  try {
    await prisma.subject.create({ data: { name, code: code || null } });
  } catch {
    return { success: false, error: "That subject name or code may already exist." };
  }
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/exams");
  return { success: true };
}

export async function renameMasterSubjectAction(id: string, nameInput: string, codeInput: string): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();
  const name = nameInput.trim();
  const code = codeInput.trim();
  if (!id || !name) return { success: false, error: "Enter a subject name." };
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.subject.findUnique({ where: { id }, select: { name: true } });
      if (!current) throw new Error("Subject not found");
      await tx.subject.update({ where: { id }, data: { name, code: code || null } });
      if (current.name !== name) {
        await Promise.all([
          tx.timetable.updateMany({ where: { subject: current.name }, data: { subject: name } }),
          tx.homework.updateMany({ where: { subject: current.name }, data: { subject: name } }),
          tx.learningMaterial.updateMany({ where: { subject: current.name }, data: { subject: name } }),
        ]);
      }
    });
  } catch {
    return { success: false, error: "Could not rename this subject. Check for duplicate names or codes." };
  }
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/exams");
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher");
  return { success: true };
}

export async function deleteMasterSubjectAction(id: string, password: string): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdmin();
  if (!id || !password) return { success: false, error: "Enter your administrator password." };

  const account = await prisma.user.findUnique({
    where: { id: admin.id },
    select: { passwordHash: true, role: true, status: true },
  });
  if (!account || account.role !== "ADMIN" || account.status !== "ACTIVE" || !(await verifyPassword(password, account.passwordHash))) {
    return { success: false, error: "Administrator password is incorrect." };
  }

  const subject = await prisma.subject.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!subject) return { success: false, error: "This subject has already been deleted. Refresh the page." };

  const [classes, teachers, marks, attendance, timetable, homework, materials] = await Promise.all([
    prisma.classSubject.count({ where: { subjectId: id } }),
    prisma.teacherSubjectAssignment.count({ where: { subjectId: id } }),
    prisma.mark.count({ where: { subjectId: id } }),
    prisma.subjectAttendanceSession.count({ where: { subjectId: id } }),
    prisma.timetable.count({ where: { subject: subject.name } }),
    prisma.homework.count({ where: { subject: subject.name } }),
    prisma.learningMaterial.count({ where: { subject: subject.name } }),
  ]);
  if (classes + teachers + marks + attendance + timetable + homework + materials > 0) {
    return { success: false, error: "This subject is still linked to classes, teachers, marks, attendance or learning records. Remove or reassign those links first. No records have been deleted." };
  }

  try {
    await prisma.subject.delete({ where: { id } });
  } catch {
    return { success: false, error: "The subject is still in use by another school record and was not deleted." };
  }

  revalidatePath("/admin/subjects");
  revalidatePath("/admin/exams");
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher");
  revalidatePath("/parent");
  return { success: true };
}

export async function loadDefaultSubjectsAction(): Promise<{ success: boolean }> {
  await requireAdmin();
  const defaultSubjects = [
    { name: "English", code: "ENG" },
    { name: "Mathematics", code: "MATH" },
    { name: "Science", code: "SCI" },
    { name: "Social Studies", code: "SST" },
    { name: "Religious Education", code: "RE" },
  ];
  try {
    for (const sub of defaultSubjects) {
      await prisma.subject.upsert({ where: { name: sub.name }, update: {}, create: sub });
    }
  } catch (error) {
    console.error("Failed to load default subjects", error);
    return { success: false };
  }
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/exams");
  return { success: true };
}
