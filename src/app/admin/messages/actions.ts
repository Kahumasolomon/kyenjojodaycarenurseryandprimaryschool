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

  const title = "School Office";
  let conversationId = complaint.conversationId;

  if (conversationId) {
    const existing = await prisma.conversation.findUnique({ where: { id: conversationId }, select: { id: true } });
    if (existing) {
      let notifyParent = false;
      await prisma.$transaction(async (tx) => {
        const existingMembers = await tx.conversationMember.findMany({
          where: { conversationId: existing.id },
          select: { userId: true },
        });
        notifyParent = !existingMembers.some((member) => member.userId === user.id) || !existingMembers.some((member) => member.userId === complaint.parentId);
        const removedMembers = await tx.conversationMember.findMany({
          where: { conversationId: existing.id, userId: { notIn: [complaint.parentId, user.id] } },
          select: { userId: true },
        });
        // Remove former ticket participants from current access without
        // deleting their membership history or the conversation's messages.
        await tx.conversationMember.updateMany({
          where: { conversationId: existing.id, userId: { notIn: [complaint.parentId, user.id] }, hiddenAt: null },
          data: { hiddenAt: new Date() },
        });
        const obsoleteNotificationUserIds = removedMembers.map((member) => member.userId);
        if (complaint.recipientId && complaint.recipientId !== complaint.parentId && complaint.recipientId !== user.id && !obsoleteNotificationUserIds.includes(complaint.recipientId)) {
          obsoleteNotificationUserIds.push(complaint.recipientId);
        }
        if (obsoleteNotificationUserIds.length) {
          await tx.notification.deleteMany({
            where: { userId: { in: obsoleteNotificationUserIds }, link: "/messages/" + existing.id },
          });
        }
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
        if (notifyParent) {
          await tx.conversationMessage.create({
            data: { conversationId: existing.id, senderId: user.id, content: "The School Office is now handling this concern. Please send any further updates in this conversation." },
          });
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "ADMIN_TICKET_CONVERSATION_TAKEOVER",
            details: JSON.stringify({ complaintId: complaint.id, ticketNo: complaint.ticketNo, conversationId: existing.id, removedMemberIds: removedMembers.map((member) => member.userId), formerRecipientId: complaint.recipientId }),
          },
        });
      });
      if (notifyParent) {
        await sendNotification(complaint.parentId, "School Office update", "The School Office is now handling your concern. Please use the Messages conversation for any updates.", "/messages/" + existing.id);
      }
    } else {
      conversationId = null;
    }
  }

  if (conversationId) {
    await prisma.complaint.updateMany({ where: { conversationId }, data: { recipientId: null } });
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
    await prisma.conversationMessage.create({
      data: { conversationId, senderId: user.id, content: "The school administration is now handling this ticket. Please send any further updates in this conversation." },
    });
    await prisma.complaint.update({ where: { id: complaint.id }, data: { conversationId, recipientId: null } });
    await sendNotification(complaint.parentId, "Admin is handling your ticket", "The school administration is now handling ticket " + complaint.ticketNo + ". Please use the Messages conversation for any updates.", "/messages/" + conversationId);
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

export async function deleteComplaintAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return;

  const id = String(formData.get("id") || "");
  if (!id) return;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: { id: true, ticketNo: true, subject: true, status: true, parentId: true, conversationId: true },
  });
  if (!complaint) return;

  await prisma.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "ADMIN_TICKET_DELETED",
        details: JSON.stringify({
          complaintId: complaint.id,
          ticketNo: complaint.ticketNo,
          subject: complaint.subject,
          previousStatus: complaint.status,
          parentId: complaint.parentId,
          conversationId: complaint.conversationId,
        }),
      },
    });
    // Delete only the ticket record. Keep its message conversation and all school records.
    await tx.complaint.delete({ where: { id: complaint.id } });
  });

  revalidatePath("/messages");
  revalidatePath("/admin/messages");
  revalidatePath("/parent");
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


/** Admin-only account-wide messaging restriction. Existing conversations and history are preserved. */
export async function restrictUserMessagingAction(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") redirect("/admin/login");

  const targetId = String(formData.get("targetId") || "");
  const durationMinutes = Number(formData.get("durationMinutes") || 0);
  const reason = String(formData.get("reason") || "").trim().slice(0, 300);
  if (!targetId || targetId === admin.id || !reason || !Number.isInteger(durationMinutes) || durationMinutes < 0 || durationMinutes > 10080) return;

  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, name: true, status: true },
  });
  if (!target || target.status !== "ACTIVE") return;

  const expiresAt = durationMinutes === 0 ? null : new Date(Date.now() + durationMinutes * 60_000);
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "ADMIN_MESSAGING_RESTRICTED",
      details: JSON.stringify({ targetId, targetName: target.name, reason, durationMinutes, expiresAt: expiresAt?.toISOString() ?? null, scope: "ALL_MESSAGING" }),
    },
  });
  await sendNotification(
    targetId,
    "Messaging access temporarily restricted",
    expiresAt
      ? "An administrator has restricted your ability to send messages until " + expiresAt.toLocaleString("en-UG", { timeZone: "Africa/Kampala", dateStyle: "medium", timeStyle: "short" }) + ". Reason: " + reason
      : "An administrator has placed an ongoing restriction on your ability to send messages. Reason: " + reason,
    "/messages",
  );
  revalidatePath("/admin/messages");
  revalidatePath("/messages");
}

export async function liftUserMessagingRestrictionAction(formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") redirect("/admin/login");
  const targetId = String(formData.get("targetId") || "");
  if (!targetId || targetId === admin.id) return;

  const target = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true, name: true } });
  if (!target) return;
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "ADMIN_MESSAGING_RESTRICTION_LIFTED",
      details: JSON.stringify({ targetId, targetName: target.name, scope: "ALL_MESSAGING" }),
    },
  });
  await sendNotification(targetId, "Messaging restriction lifted", "The administrator has restored your ability to send messages.", "/messages");
  revalidatePath("/admin/messages");
  revalidatePath("/messages");
}
