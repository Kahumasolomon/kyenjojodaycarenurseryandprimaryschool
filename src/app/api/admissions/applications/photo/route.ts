import { createHash } from "crypto";
import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const applicationNo = url.searchParams.get("applicationNo") || "";
  const key = url.searchParams.get("key") || "";
  if (!/^TMP-\\d{4}-[A-F0-9]{8}$/.test(applicationNo)) {
    return NextResponse.json({ error: "Application photo not found." }, { status: 404 });
  }

  try {
    const application = await prisma.admissionApplication.findUnique({
      where: { applicationNo },
      select: { photoUrl: true, status: true, expiresAt: true, accessTokenHash: true },
    });
    if (!application) return NextResponse.json({ error: "Application photo not found." }, { status: 404 });

    if (key) {
      const digest = createHash("sha256").update(key).digest("hex");
      if (application.status !== "PENDING" || application.expiresAt <= new Date() || application.accessTokenHash !== digest) {
        return NextResponse.json({ error: "Application photo not found." }, { status: 404 });
      }
    } else {
      await requireAdmin();
    }

    const file = await get(application.photoUrl, { access: "private" });
    if (!file || file.statusCode !== 200) {
      return NextResponse.json({ error: "Application photo not found." }, { status: 404 });
    }
    return new Response(file.stream, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Admission application photo read failed", error);
    return NextResponse.json({ error: "Application photo could not be loaded." }, { status: 403 });
  }
}
