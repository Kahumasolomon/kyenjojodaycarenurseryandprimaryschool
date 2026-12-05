"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveAttendanceAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (!teacher) return;

  const learnerIds = formData.getAll("learnerIds") as string[];

  // Get today's date without the time
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const learnerId of learnerIds) {
    const status = String(formData.get(`status_${learnerId}`) || "PRESENT");
    
    // Upsert: Create if doesn't exist, update if it does
    await prisma.attendance.upsert({
      where: { learnerId_date: { learnerId, date: today } },
      update: { status, teacherId: teacher.id },
      create: { learnerId, date: today, status, teacherId: teacher.id },
    });
  }

  revalidatePath("/teacher");
}