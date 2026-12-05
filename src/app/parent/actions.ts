"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function sendMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();

  if (!receiverId || !content) return;

  await prisma.message.create({
    data: {
      senderId: user.id,
      receiverId,
      content,
    },
  });

  revalidatePath("/parent");
}

export async function submitComplaintAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return;

  const subject = String(formData.get("subject") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!subject || !description) return;

  // Generate a ticket number like TICK-2024-XXXX
  const ticketNo = `TICK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  await prisma.complaint.create({
    data: {
      ticketNo,
      parentId: user.id,
      subject,
      description,
    },
  });

  revalidatePath("/parent");
}