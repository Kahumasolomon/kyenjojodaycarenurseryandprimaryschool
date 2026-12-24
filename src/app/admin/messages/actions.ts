"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";


export async function openComplaintConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/login");

  const id = String(formData.get("id") || "");
  if (!id) return;
  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: { id: true, parentId: true, recipientId: true, conversationId: true, ticketNo: true, subject: true },
  });
  if (!complaint) return;

  const title = ("Ticket " + complaint.ticketNo + " · " + complaint.subject).slice(0, 100);
  let conversationId = complaint.conversationId;

  if (conversationId) {
    const existing = await prisma.conversation.findUnique({ where: { id: conversationId }, select: { id: true } });
    if (existing) {
      await prisma.$transaction(async (tx) => {
        const removedMembers = await tx.conversationMember.findMany({
          where: { conversationId: existing.id, userId: { notIn: [complaint.parentId, user.id] } },
          select: { userId: true },
        });
        await tx.conversationMember.deleteMany({
          where: { conversationId: existing.id, userId: { notIn: [complaint.parentId, user.id] } },
        });
        await tx.conversationMember.createMany({
          data: [{ conversationId: existing.id, userId: complaint.parentId }, { conversationId: existing.id, userId: user.id }],
          skipDuplicates: true,
        });
        await tx.conversationMember.updateMany({
          where: { conversationId: existing.id, userId: { in: [complaint.parentId, user.id] } },
          data: { hiddenAt: null },
        });
        await tx.conversation.update({
          where: { id: existing.id },
          data: { type: "GROUP", title, directKey: null, updatedAt: new Date() },
        });
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "ADMIN_TICKET_CONVERSATION_TAKEOVER",
            details: JSON.stringify({ complaintId: complaint.id, ticketNo: complaint.ticketNo, conversationId: existing.id, removedMemberIds: removedMembers.map((member) => member.userId), formerRecipientId: complaint.recipientId }),
          },
        });
      });
    } else {
      conversationId = null;
    }
  }

  if (conversationId && complaint.recipientId) {
    await prisma.complaint.update({ where: { id: complaint.id }, data: { recipientId: null } });
  }

  if (!conversationId) {
    const created = await prisma.conversation.create({
      data: {
        type: "GROUP",
        title,
        createdById: user.id,
        members: { create: [{ userId: complaint.parentId }, { userId: user.id }] },
      },
      select: { id: true },
    });
    conversationId = created.id;
    await prisma.complaint.update({ where: { id: complaint.id }, data: { conversationId, recipientId: null } });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ADMIN_TICKET_CONVERSATION_CREATED",
        details: JSON.stringify({ complaintId: complaint.id, ticketNo: complaint.ticketNo, conversationId }),
      },
    });
  }

  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
  redirect("/messages/" + conversationId);
}

export async function resolveComplaintAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return;

  const id = String(formData.get("id") || "");
  if (!id) return;

  const complaint = await prisma.complaint.findUnique({ where: { id }, select: { parentId: true, conversationId: true, ticketNo: true, subject: true } });
  if (!complaint) return;

  await prisma.complaint.update({
    where: { id },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
  const conversationLink = complaint.conversationId ? `/messages/${complaint.conversationId}` : "/parent";
  await sendNotification(complaint.parentId, "Complaint update", `Your complaint ${complaint.ticketNo} (${complaint.subject}) has been marked as resolved.`, conversationLink);
  revalidatePath("/admin/messages");
  revalidatePath("/teacher/messages");
  revalidatePath("/messages?view=concerns");
  revalidatePath("/parent/messages");
  revalidatePath("/parent");
}
