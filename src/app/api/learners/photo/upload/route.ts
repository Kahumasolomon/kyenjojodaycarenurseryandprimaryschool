import { randomUUID } from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PHOTO_BYTES = 200 * 1024;

function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 4 &&
    bytes[0] === 0xff && bytes[1] === 0xd8 &&
    bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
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
    const blob = await put(pathname, Buffer.from(bytes), {
      access: "public",
      addRandomSuffix: true,
      contentType: "image/jpeg",
    });
    log("blob-upload-finished", { fileSize: bytes.byteLength });
    return NextResponse.json({ url: blob.url });
  } catch (error) {
    log("upload-failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
    console.error("Learner photo upload failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The learner photo could not be uploaded." },
      { status: 400 },
    );
  }
}
