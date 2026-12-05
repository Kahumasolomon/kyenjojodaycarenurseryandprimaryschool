"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type TimetableState = { error: string | null; success: boolean };

export async function createSlotAction(_prev: TimetableState, formData: FormData): Promise<TimetableState> {
  await requireAdmin();

  const classLevel = String(formData.get("classLevel") || "").trim();
  const dayOfWeek = String(formData.get("dayOfWeek") || "").trim();
  const startTime = String(formData.get("startTime") || "").trim();
  const endTime = String(formData.get("endTime") || "").trim();
  const subject = String(formData.get("subject") || "").trim();
  const teacher = String(formData.get("teacher") || "").trim();

  if (!classLevel || !dayOfWeek || !startTime || !endTime || !subject) {
    return { error: "All fields except teacher are required.", success: false };
  }

  try {
    await prisma.timetable.create({
      data: { classLevel, dayOfWeek, startTime, endTime, subject, teacher: teacher || null },
    });
  } catch (error) {
    return { error: "Could not save slot.", success: false };
  }
  revalidatePath("/admin/timetable");
  return { error: null, success: true };
}

export async function deleteSlotAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.timetable.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/timetable");
}