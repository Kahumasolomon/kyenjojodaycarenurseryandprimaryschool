import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { head } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canAccessConversation, canPostToConversation } from "@/lib/conversations";
import { getCurrentUser } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "application/pdf", "text/plain", "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg", "audio/wav", "audio/aac",
];

type UploadPayload = {
  conversationId: string;
  replyToId?: string | null;
  learnerId?: string | null;
  kind: "file" | "voice";
  originalName: string;
};
type TokenPayload = UploadPayload & { userId: string };

function safeName(value: string) {
  return value.replace(/[\/\\]/g, "_").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 140) || "attachment";
}

function parsePayload(value: string | null | undefined): UploadPayload | null {
  if (!value || value.length > 1200) return null;
  try {
    const parsed = JSON.parse(value) as UploadPayload;
    if (!parsed.conversationId || !["file", "voice"].includes(parsed.kind) || typeof parsed.originalName !== "string") return null;
    if (parsed.replyToId && typeof parsed.replyToId !== "string") return null;
    return { ...parsed, originalName: safeName(parsed.originalName) };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "File storage is not configured. Please contact the school administrator." }, { status: 503 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getCurrentUser();
        if (!user || user.role === "LEARNER") throw new Error("Sign in with an eligible school account.");
        const payload = parsePayload(clientPayload);
        if (!payload || !(await canAccessConversation(user.id, payload.conversationId)) || !(await canPostToConversation(user.id, payload.conversationId))) {
          throw new Error("You cannot attach files in this conversation.");
        }
        if (payload.learnerId) {
          const linkedLearner = await prisma.learnerProfile.findFirst({ where: { id: payload.learnerId, guardians: { some: { guardian: { userId: user.id } } } }, select: { id: true } });
          if (user.role !== "PARENT" || !linkedLearner) throw new Error("You can only attach a message to a learner linked to your parent account.");
        }
        if (payload.replyToId) {
          const reply = await prisma.conversationMessage.findFirst({
            where: { id: payload.replyToId, conversationId: payload.conversationId, deletedAt: null },
            select: { id: true },
          });
          if (!reply) throw new Error("The reply target is no longer available.");
        }
        if (!pathname.startsWith("messages/" + payload.conversationId + "/") || pathname.includes("..")) {
          throw new Error("Invalid attachment path.");
        }
        return {
          access: "private",
          addRandomSuffix: true,
          // Some browsers report audio-only MediaRecorder WebM as video/webm.
          // Permit that label only for voice-note uploads; ordinary file uploads remain unchanged.
          allowedContentTypes: payload.kind === "voice"
            ? ["audio/*", "video/webm"]
            : ["image/*", "audio/*", "application/pdf", "text/plain", "text/csv",
                "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
          maximumSizeInBytes: MAX_FILE_BYTES,
          tokenPayload: JSON.stringify({ ...payload, userId: user.id } satisfies TokenPayload),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const payload = JSON.parse(tokenPayload || "null") as TokenPayload | null;
        if (!payload?.userId || !payload.conversationId ||
            !blob.pathname.startsWith("messages/" + payload.conversationId + "/")) {
          throw new Error("Invalid completed attachment.");
        }
        const metadata = await head(blob.pathname);
        const uploadedMimeType = blob.contentType.split(";")[0].trim().toLowerCase();
        // The recorder is initialized with audio tracks only. Normalize browsers that
        // label their audio-only WebM container as video/webm before storing/serving it.
        const mimeType = payload.kind === "voice" && uploadedMimeType === "video/webm"
          ? "audio/webm"
          : uploadedMimeType;
        if (metadata.size > MAX_FILE_BYTES || !ALLOWED_TYPES.includes(mimeType)) {
          throw new Error("This attachment type or size is not allowed.");
        }
        const sender = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, role: true, status: true },
        });
        if (!sender || sender.status !== "ACTIVE" || sender.role === "LEARNER" ||
            !(await canAccessConversation(payload.userId, payload.conversationId)) || !(await canPostToConversation(payload.userId, payload.conversationId))) {
          throw new Error("Conversation access changed before upload completed.");
        }
        const existing = await prisma.conversationAttachment.findUnique({
          where: { blobPathname: blob.pathname },
          select: { id: true },
        });
        if (existing) return;
        if (payload.learnerId) {
          const linkedLearner = await prisma.learnerProfile.findFirst({ where: { id: payload.learnerId, guardians: { some: { guardian: { userId: payload.userId } } } }, select: { id: true } });
          if (sender.role !== "PARENT" || !linkedLearner) throw new Error("Learner access changed before upload completed.");
        }
        if (payload.replyToId) {
          const reply = await prisma.conversationMessage.findFirst({
            where: { id: payload.replyToId, conversationId: payload.conversationId, deletedAt: null },
            select: { id: true },
          });
          if (!reply) throw new Error("The reply target is no longer available.");
        }
        const isVoice = payload.kind === "voice" && mimeType.startsWith("audio/");
        await prisma.$transaction(async (tx) => {
          const recipients = await tx.conversationMember.findMany({
            where: { conversationId: payload.conversationId, userId: { not: payload.userId } },
            select: { userId: true },
          });
          const message = await tx.conversationMessage.create({
            data: {
              conversationId: payload.conversationId,
              senderId: payload.userId,
              content: isVoice ? "Voice note" : "Attachment: " + payload.originalName,
              replyToId: payload.replyToId || null,
              learnerId: payload.learnerId || null,
              deliveries: { create: recipients.map(({ userId }) => ({ recipientId: userId })) },
            },
            select: { id: true },
          });
          await tx.conversationAttachment.create({
            data: {
              messageId: message.id,
              senderId: payload.userId,
              blobPathname: blob.pathname,
              originalName: payload.originalName,
              mimeType,
              sizeBytes: metadata.size,
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
              storageScope: process.env.VERCEL_ENV === "preview" ? "PREVIEW" : "PRODUCTION",
            },
          });
          await tx.conversation.update({
            where: { id: payload.conversationId },
            data: { updatedAt: new Date() },
          });
        });
        const members = await prisma.conversationMember.findMany({
          where: { conversationId: payload.conversationId, userId: { not: payload.userId } },
          select: { userId: true },
        });
        await Promise.all(members.map(({ userId }) => sendNotification(
          userId,
          isVoice ? "New voice note" : "New attachment",
          isVoice ? "A voice note was shared with you." : payload.originalName + " was shared with you.",
          "/messages/" + payload.conversationId,
        )));
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("Message attachment upload failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 },
    );
  }
}
