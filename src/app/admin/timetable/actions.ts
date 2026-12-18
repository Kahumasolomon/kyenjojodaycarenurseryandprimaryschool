"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type TimetableState = { error: string | null; success: boolean };

function readSlot(formData: FormData) {
  return {
    classLevel: String(formData.get("classLevel") || "").trim(),
    dayOfWeek: String(formData.get("dayOfWeek") || "").trim(),
    startTime: String(formData.get("startTime") || "").trim(),
    endTime: String(formData.get("endTime") || "").trim(),
    subject: String(formData.get("subject") || "").trim(),
    teacher: String(formData.get("teacher") || "").trim(),
  };
}

function validSlot(slot: ReturnType<typeof readSlot>) {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!slot.classLevel || !days.includes(slot.dayOfWeek) || !time.test(slot.startTime) ||
      !time.test(slot.endTime) || slot.startTime >= slot.endTime || !slot.subject) {
    return "Choose a class, weekday, valid start and end times, and enter a subject. End time must be after start time.";
  }
  return null;
}

async function validateAllocatedSubject(classLevel: string, subjectName: string) {
  const allocation = await prisma.classSubject.findFirst({
    where: { classLevel, subject: { name: subjectName } },
    select: { subjectId: true },
  });
  return Boolean(allocation);
}

async function validateAssignedTeacher(classLevel: string, subjectName: string, teacherName: string) {
  if (!teacherName) return true;
  const [classTeacher, subjectTeacher] = await Promise.all([
    prisma.classTeacherAssignment.findFirst({
      where: { classLevel, teacher: { user: { name: teacherName, status: "ACTIVE" } } },
      select: { id: true },
    }),
    prisma.teacherSubjectAssignment.findFirst({
      where: { classLevel, subject: { name: subjectName }, teacher: { user: { name: teacherName, status: "ACTIVE" } } },
      select: { id: true },
    }),
  ]);
  return Boolean(classTeacher || subjectTeacher);
}

function refreshTimetable() {
  revalidatePath("/admin/timetable");
  revalidatePath("/teacher");
  revalidatePath("/parent");
  revalidatePath("/parent/dashboard");
}

export async function createSlotAction(_prev: TimetableState, formData: FormData): Promise<TimetableState> {
  await requireAdmin();
  const slot = readSlot(formData);
  const error = validSlot(slot);
  if (error) return { error, success: false };

  try {
    if (!(await validateAllocatedSubject(slot.classLevel, slot.subject))) return { error: "Choose a subject allocated to this class in Admin → Class Subjects.", success: false };
    if (!(await validateAllocatedSubject(slot.classLevel, slot.subject))) return { error: "Choose a subject allocated to this class in Admin → Class Subjects.", success: false };
    if (!(await validateAssignedTeacher(slot.classLevel, slot.subject, slot.teacher))) return { error: "Choose only the class teacher or a teacher assigned to this class and subject.", success: false };
    const clash = await prisma.timetable.findFirst({
      where: { classLevel: slot.classLevel, dayOfWeek: slot.dayOfWeek,
        startTime: { lt: slot.endTime }, endTime: { gt: slot.startTime } },
    });
    if (clash) return { error: "This class already has a lesson during that time. Adjust the time or edit the existing slot.", success: false };
    await prisma.timetable.create({ data: { ...slot, teacher: slot.teacher || null } });
  } catch {
    return { error: "Could not save the lesson. Please try again.", success: false };
  }
  refreshTimetable();
  return { error: null, success: true };
}

export async function updateSlotAction(_prev: TimetableState, formData: FormData): Promise<TimetableState> {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return { error: "Timetable slot not found.", success: false };
  const slot = readSlot(formData);
  const error = validSlot(slot);
  if (error) return { error, success: false };

  try {
    if (!(await validateAssignedTeacher(slot.classLevel, slot.subject, slot.teacher))) return { error: "Choose only the class teacher or a teacher assigned to this class and subject.", success: false };
    const clash = await prisma.timetable.findFirst({
      where: { id: { not: id }, classLevel: slot.classLevel, dayOfWeek: slot.dayOfWeek,
        startTime: { lt: slot.endTime }, endTime: { gt: slot.startTime } },
    });
    if (clash) return { error: "This class already has another lesson during that time.", success: false };
    await prisma.timetable.update({ where: { id }, data: { ...slot, teacher: slot.teacher || null } });
  } catch {
    return { error: "Could not update the lesson. Please try again.", success: false };
  }
  refreshTimetable();
  return { error: null, success: true };
}

export async function deleteSlotAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.timetable.delete({ where: { id } }).catch(() => {});
  refreshTimetable();
}
