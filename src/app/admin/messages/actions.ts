"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canMessageUser } from "@/lib/messaging";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export async function replyMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();
  if (!receiverId || !content || content.length > 4000) return;
  if (!(await canMessageUser(user.id, receiverId))) return;

  await prisma.message.create({ data: { senderId: user.id, receiverId, content } });
  await sendNotification(receiverId, "New Message from School Staff", content, "/notifications");
  revalidatePath("/admin/messages");
  revalidatePath("/teacher/messages");
  revalidatePath("/parent");
}

export async function resolveComplaintAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return;

  const id = String(formData.get("id") || "");
  if (!id) return;

  await prisma.complaint.update({
    where: { id },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
  revalidatePath("/admin/messages");
}
