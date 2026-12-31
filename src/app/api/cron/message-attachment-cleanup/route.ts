import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Private file storage is not configured." }, { status: 503 });
  }

  const storageScope = process.env.VERCEL_ENV === "preview" ? "PREVIEW" : "PRODUCTION";
  const now = new Date();

  // Existing messaging attachments move to the agreed 72-hour lifetime,
  // measured from their original upload time. This update is idempotent.
  const updatedLegacyRecords = await prisma.$executeRaw`
    UPDATE "ConversationAttachment"
    SET "expiresAt" = "createdAt" + INTERVAL '72 hours'
    WHERE "storageScope" = ${storageScope}
      AND "deletedAt" IS NULL
      AND "expiresAt" < "createdAt" + INTERVAL '72 hours'
  `;

  const expired = await prisma.conversationAttachment.findMany({
    where: { storageScope, deletedAt: null, expiresAt: { lte: now } },
    select: { id: true, blobPathname: true },
    orderBy: { expiresAt: "asc" },
    take: 500,
  });

  let deleted = 0;
  let failed = 0;
  for (const attachment of expired) {
    try {
      await del(attachment.blobPathname);
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      deleted += 1;
    } catch (error) {
      failed += 1;
      console.error("Expired message attachment cleanup failed", attachment.id, error);
    }
  }

  return NextResponse.json({
    storageScope,
    updatedLegacyRecords: Number(updatedLegacyRecords),
    expiredFound: expired.length,
    deleted,
    failed,
    remainingMayNeedNextRun: expired.length === 500,
  }, { status: failed ? 500 : 200 });
}
