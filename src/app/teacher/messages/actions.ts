"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canMessageUser } from "@/lib/messaging";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

async function sendTeacherMessage(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();
  if (!receiverId || !content || content.length > 4000) return;
  if (!(await canMessageUser(user.id, receiverId))) return;

  await prisma.message.create({ data: { senderId: user.id, receiverId, content } });
  await sendNotification(receiverId, "New Message from School Staff", content, "/notifications");
  revalidatePath("/teacher/messages");
  revalidatePath("/parent");
  revalidatePath("/admin/messages");
}

export async function teacherSendMessageAction(formData: FormData) {
  await sendTeacherMessage(formData);
}

export async function teacherReplyAction(formData: FormData) {
  await sendTeacherMessage(formData);
}
