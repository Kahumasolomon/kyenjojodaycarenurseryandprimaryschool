"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function teacherSendMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();

  if (!receiverId || !content) return;

  await prisma.message.create({
    data: { senderId: user.id, receiverId, content },
  });

  revalidatePath("/teacher/messages");
}

export async function teacherReplyAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();

  if (!receiverId || !content) return;

  await prisma.message.create({
    data: { senderId: user.id, receiverId, content },
  });

  revalidatePath("/teacher/messages");
}