import { randomUUID } from "crypto";
import { get, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getCurrentUser, requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PHOTO_BYTES = 200 * 1024;

function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 4 &&
    bytes[0] === 0xff && bytes[1] === 0xd8 &&
    bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

function isLearnerPhotoPath(pathname: string) {
  return /^learners\/[0-9a-f-]{36}-passport\.jpg$/i.test(pathname) || /^admission-applications\/[0-9a-f]{32}\.jpg$/i.test(pathname);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authorised to view learner photos." }, { status: 403 });
  }

  const pathname = new URL(request.url).searchParams.get("pathname") || "";
  if (!isLearnerPhotoPath(pathname)) {
    return NextResponse.json({ error: "Invalid learner photo path." }, { status: 400 });
  }

  try {
    if (user.role !== "ADMIN") {
      if (user.role !== "PARENT") {
        return NextResponse.json({ error: "Not authorised to view learner photos." }, { status: 403 });
      }
      const photoUrl = `/api/learners/photo/upload?pathname=${encodeURIComponent(pathname)}`;
      const linkedLearner = await prisma.learnerProfile.findFirst({
        where: {
          photoUrl,
          guardians: { some: { guardian: { userId: user.id } } },
        },
        select: { id: true },
      });
      if (!linkedLearner) {
        return NextResponse.json({ error: "This learner photo is not linked to your parent account." }, { status: 403 });
      }
    }
    const file = await get(pathname, { access: "private" });
    if (!file || file.statusCode !== 200) {
      return NextResponse.json({ error: "Learner photo not found." }, { status: 404 });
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
    console.error("Learner photo read failed", error);
    return NextResponse.json({ error: "Learner photo could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const requestId = request.headers.get("x-vercel-id") || randomUUID();
  const startedAt = Date.now();
  const log = (phase: string, details: Record<string, string | number> = {}) => {
    console.info("[learner-photo-upload]", { requestId, phase, elapsedMs: Date.now() - startedAt, ...details });
  };

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    log("missing-storage-token");
    return NextResponse.json(
      { error: "Photo storage is not configured. Please contact the school administrator." },
      { status: 503 },
    );
  }

  try {
    log("authorization-started");
    await requireAdmin();
    log("authorization-finished");

    const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (contentType !== "image/jpeg") {
      log("rejected-content-type");
      return NextResponse.json({ error: "Learner photos must be JPEG images." }, { status: 415 });
    }

    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_PHOTO_BYTES) {
      log("rejected-content-length", { declaredLength });
      return NextResponse.json({ error: "The learner photo must be 200 KB or smaller." }, { status: 413 });
    }

    log("request-body-read-started");
    const bytes = new Uint8Array(await request.arrayBuffer());
    log("request-body-read-finished", { fileSize: bytes.byteLength });

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
      return NextResponse.json({ error: "The learner photo must be between 1 byte and 200 KB." }, { status: 413 });
    }
    if (!isJpeg(bytes)) {
      return NextResponse.json({ error: "The uploaded file is not a valid JPEG image." }, { status: 415 });
    }

    const pathname = `learners/${randomUUID()}-passport.jpg`;
    log("blob-upload-started", { fileSize: bytes.byteLength });
    await put(pathname, Buffer.from(bytes), {
      access: "private",
      addRandomSuffix: false,
      contentType: "image/jpeg",
    });
    log("blob-upload-finished", { fileSize: bytes.byteLength });
    const url = `/api/learners/photo/upload?pathname=${encodeURIComponent(pathname)}`;
    return NextResponse.json({ url });
  } catch (error) {
    log("upload-failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
    console.error("Learner photo upload failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The learner photo could not be uploaded." },
      { status: 400 },
    );
  }
}
