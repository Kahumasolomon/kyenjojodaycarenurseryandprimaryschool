"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canMessageUser, createDirectConversationMessage } from "@/lib/messaging";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export type ActionState = { success: boolean; error: string | null };

export async function sendMessageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return { success: false, error: "Unauthorized." };

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();

  if (!receiverId || !content) return { success: false, error: "Please select a recipient and type a message." };
  if (content.length > 4000) return { success: false, error: "Messages must be 4,000 characters or fewer." };
  try {
    const conversationId = await createDirectConversationMessage(user.id, receiverId, content);
    if (!conversationId) return { success: false, error: "You are not allowed to message this recipient, or the conversation could not be opened." };
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
    revalidatePath("/parent");
    return { success: true, error: null };
  } catch {
    return { success: false, error: "Could not send the message. Please try again." };
  }
}

export async function submitComplaintAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return { success: false, error: "Unauthorized." };

  const receiverId = String(formData.get("receiverId") || "");
  const subject = String(formData.get("subject") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!receiverId || !subject || !description) return { success: false, error: "Choose who should receive the complaint and complete both fields." };
  if (subject.length > 150 || description.length > 3500) return { success: false, error: "Keep the subject under 150 characters and the details under 3,500 characters." };
  if (!(await canMessageUser(user.id, receiverId))) return { success: false, error: "You are not allowed to send a complaint to this recipient." };

  const ticketNo = `TICK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const content = `COMPLAINT · ${ticketNo}\nSubject: ${subject}\n\n${description}`;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const directKey = [user.id, receiverId].sort().join(":");
      const conversation = await tx.conversation.upsert({
        where: { directKey },
        update: {},
        create: {
          type: "DIRECT",
          directKey,
          createdById: user.id,
          members: { create: [{ userId: user.id }, { userId: receiverId }] },
        },
        select: { id: true },
      });
      await tx.conversationMember.createMany({
        data: [
          { conversationId: conversation.id, userId: user.id },
          { conversationId: conversation.id, userId: receiverId },
        ],
        skipDuplicates: true,
      });
      await tx.conversationMessage.create({
        data: { conversationId: conversation.id, senderId: user.id, content },
      });
      await tx.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      });
      const complaint = await tx.complaint.create({
        data: {
          ticketNo,
          parentId: user.id,
          recipientId: receiverId,
          conversationId: conversation.id,
          subject,
          description,
        },
        select: { id: true },
      });
      return { conversationId: conversation.id, complaintId: complaint.id };
    });

    await sendNotification(receiverId, "New complaint", `${ticketNo}: ${subject}`, `/messages/${result.conversationId}`);
    const administrators = await prisma.user.findMany({
      where: { role: "ADMIN", status: "ACTIVE", id: { not: receiverId } },
      select: { id: true },
    });
    await Promise.all(administrators.map(({ id }) =>
      sendNotification(id, "Parent complaint received", `${ticketNo}: ${subject} — submitted by ${user.name}.`, "/admin/messages#complaints")
    ));

    revalidatePath("/messages");
    revalidatePath(`/messages/${result.conversationId}`);
    revalidatePath("/parent");
    revalidatePath("/admin/messages");
    return { success: true, error: null };
  } catch (error) {
    console.error("Could not submit complaint", error);
    return { success: false, error: "Could not submit the complaint. Please try again." };
  }
}
