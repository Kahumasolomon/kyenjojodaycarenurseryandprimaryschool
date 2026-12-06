"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export type ActionState = { success: boolean; error: string | null };

export async function sendMessageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return { success: false, error: "Unauthorized." };

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();

  if (!receiverId || !content) return { success: false, error: "Please select a recipient and type a message." };

  try {
    await prisma.message.create({
      data: { senderId: user.id, receiverId, content },
    });
    
    // --- SEND NOTIFICATION ---
    await sendNotification(receiverId, "New Message from Parent", content, "/admin/messages");

    revalidatePath("/parent");
    revalidatePath("/admin/messages");
    revalidatePath("/teacher/messages");
    
    return { success: true, error: null };
  } catch (error: any) {
    return { success: false, error: "Database error: Could not send message." };
  }
}

export async function submitComplaintAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") return { success: false, error: "Unauthorized." };

  const subject = String(formData.get("subject") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!subject || !description) return { success: false, error: "Please fill all fields." };

  const ticketNo = `TICK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    await prisma.complaint.create({
      data: { ticketNo, parentId: user.id, subject, description },
    });
    
    revalidatePath("/parent");
    revalidatePath("/admin/messages");
    
    return { success: true, error: null };
  } catch (error: any) {
    return { success: false, error: "Database error: Could not submit complaint." };
  }
}