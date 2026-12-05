"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type HomeworkState = { error: string | null; success: boolean };

export async function createHomeworkAction(_prev: HomeworkState, formData: FormData): Promise<HomeworkState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { error: "Unauthorized", success: false };

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (!teacher || !teacher.assignedClass) return { error: "No class assigned to you.", success: false };

  const subject = String(formData.get("subject") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const dueDateRaw = String(formData.get("dueDate") || "");

  if (!subject || !title || !description || !dueDateRaw) {
    return { error: "All fields are required.", success: false };
  }

  const dueDate = new Date(dueDateRaw);
  if (isNaN(dueDate.getTime())) return { error: "Invalid due date.", success: false };

  try {
    await prisma.homework.create({
      data: { classLevel: teacher.assignedClass, subject, title, description, dueDate, teacherId: teacher.id },
    });
  } catch (error) {
    return { error: "Could not save homework.", success: false };
  }
  revalidatePath("/teacher/homework");
  return { error: null, success: true };
}