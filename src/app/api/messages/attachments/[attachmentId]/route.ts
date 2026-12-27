import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canAccessConversation } from "@/lib/conversations";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: { attachmentId: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const attachment = await prisma.conversationAttachment.findFirst({
    where: {
      id: params.attachmentId,
      message: {
        deletedAt: null,
        conversation: { members: { some: { userId: user.id } } },
      },
    },
    select: { blobPathname: true, originalName: true, mimeType: true, expiresAt: true, deletedAt: true, storageScope: true, message: { select: { conversationId: true } } },
  });
  if (!attachment || !(await canAccessConversation(user.id, attachment.message.conversationId))) return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  if (attachment.deletedAt || attachment.expiresAt <= new Date()) {
    return NextResponse.json({ error: "This attachment has expired. Ask the sender to share it again." }, { status: 410 });
  }

  if (process.env.VERCEL_ENV === "preview" && attachment.storageScope !== "PREVIEW") {
    return NextResponse.json({ error: "This attachment belongs to the live school's file storage and is not copied into the preview." }, { status: 410 });
  }
  try {
    const blob = await get(attachment.blobPathname, { access: "private" });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return NextResponse.json({ error: "Attachment is no longer available." }, { status: 410 });
    }
    const inline = attachment.mimeType.startsWith("audio/") || attachment.mimeType.startsWith("image/");
    const encodedName = encodeURIComponent(attachment.originalName);
    return new Response(blob.stream, {
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Length": String(blob.blob.size),
        "Content-Disposition": (inline ? "inline" : "attachment") + "; filename*=UTF-8''" + encodedName,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Could not read private message attachment", error);
    return NextResponse.json({ error: "Attachment could not be opened." }, { status: 500 });
  }
}
