import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  if (request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  // Never let a Preview cron delete Production blobs or the reverse.
  const storageScope = process.env.VERCEL_ENV === "preview" ? "PREVIEW" : "PRODUCTION";
  const pendingScope = storageScope + "_PENDING_DELETE";
  const expired = await prisma.conversationAttachment.findMany({
    where: {
      OR: [
        { expiresAt: { lte: now }, deletedAt: null, storageScope },
        // Retry files hidden by moderation/deletion, including legacy rows
        // hidden before this retry marker was introduced.
        { deletedAt: { not: null }, storageScope: { in: [storageScope, pendingScope] } },
        { storageScope: pendingScope },
      ],
    },
    select: { id: true, blobPathname: true, storageScope: true, deletedAt: true },
    orderBy: { expiresAt: "asc" },
    take: 100,
  });

  let deleted = 0;
  const errors: string[] = [];
  for (const attachment of expired) {
    const baseScope = attachment.storageScope.replace(/_PENDING_DELETE$/, "");
    const retryScope = baseScope + "_PENDING_DELETE";
    try {
      // Persist the pending state before touching Blob storage. If the
      // function stops midway, the next scheduled run will retry this file.
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, storageScope: attachment.storageScope },
        data: { deletedAt: attachment.deletedAt ?? now, storageScope: retryScope },
      });
      await del(attachment.blobPathname);
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, storageScope: retryScope },
        data: { deletedAt: attachment.deletedAt ?? now, storageScope: baseScope + "_DELETED" },
      });
      deleted += 1;
    } catch (error) {
      console.error("Message attachment cleanup failed", attachment.id, error);
      errors.push(attachment.id);
    }
  }

  return NextResponse.json({ checked: expired.length, deleted, failed: errors.length });
}
