"use server";

import { getCurrentUser } from "@/lib/session";
import { createDirectConversationMessage } from "@/lib/messaging";
import { revalidatePath } from "next/cache";

async function sendTeacherMessage(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();
  if (!receiverId || !content || content.length > 4000) return;
  const conversationId = await createDirectConversationMessage(user.id, receiverId, content);
  if (!conversationId) return;
  revalidatePath("/messages");
  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/teacher");
  revalidatePath("/parent");
  revalidatePath("/admin");
}

export async function teacherSendMessageAction(formData: FormData) {
  await sendTeacherMessage(formData);
}

export async function teacherReplyAction(formData: FormData) {
  await sendTeacherMessage(formData);
}
