"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export async function resolveComplaintAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return;

  const id = String(formData.get("id") || "");
  if (!id) return;

  const complaint = await prisma.complaint.findUnique({ where: { id }, select: { parentId: true, recipientId: true, conversationId: true, ticketNo: true, subject: true } });
  if (!complaint) return;

  await prisma.complaint.update({
    where: { id },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
  const conversationLink = complaint.conversationId ? `/messages/${complaint.conversationId}` : "/parent";
  await sendNotification(complaint.parentId, "Complaint update", `Your complaint ${complaint.ticketNo} (${complaint.subject}) has been marked as resolved.`, conversationLink);
  if (complaint.recipientId && complaint.recipientId !== complaint.parentId) {
    await sendNotification(complaint.recipientId, "Complaint resolved", `Complaint ${complaint.ticketNo} (${complaint.subject}) has been marked as resolved.`, conversationLink);
  }
  revalidatePath("/admin/messages");
  revalidatePath("/teacher/messages");
  revalidatePath("/messages?view=concerns");
  revalidatePath("/parent/messages");
  revalidatePath("/parent");
}
