"use server";

import { getCurrentUser } from "@/lib/session";
import { createDirectConversationMessage } from "@/lib/messaging";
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

