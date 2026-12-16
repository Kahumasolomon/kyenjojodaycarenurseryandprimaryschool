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

  const expired = await prisma.conversationAttachment.findMany({
    where: { expiresAt: { lte: new Date() }, deletedAt: null },
    select: { id: true, blobPathname: true },
    orderBy: { expiresAt: "asc" },
    take: 100,
  });
  let deleted = 0;
  const errors: string[] = [];
  for (const attachment of expired) {
    try {
      await del(attachment.blobPathname, { access: "private" });
      await prisma.conversationAttachment.updateMany({
        where: { id: attachment.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      deleted += 1;
    } catch (error) {
      console.error("Expired message attachment cleanup failed", attachment.id, error);
      errors.push(attachment.id);
    }
  }
  return NextResponse.json({ checked: expired.length, deleted, failed: errors.length });
}
