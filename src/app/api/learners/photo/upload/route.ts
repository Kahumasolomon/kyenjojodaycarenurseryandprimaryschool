import { randomUUID } from "crypto";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";

const MAX_PHOTO_BYTES = 200 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg"];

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

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    log("invalid-request-body");
    return NextResponse.json({ error: "Invalid photo upload request." }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        log("authorization-started");
        await requireAdmin();
        log("authorization-finished");

        if (!pathname.startsWith("learners/") || pathname.includes("..") || pathname.includes("\\")) {
          throw new Error("Invalid learner photo path.");
        }

        return {
          access: "public",
          addRandomSuffix: true,
          allowedContentTypes: ALLOWED_PHOTO_TYPES,
          maximumSizeInBytes: MAX_PHOTO_BYTES,
        };
      },
      onUploadCompleted: async ({ blob }) => {
        log("blob-completion-started");
        if (!blob.pathname.startsWith("learners/") || !ALLOWED_PHOTO_TYPES.includes(blob.contentType.split(";")[0].toLowerCase())) {
          log("blob-completion-rejected");
          throw new Error("Learner photos must be JPEG images no larger than 200 KB.");
        }
        log("blob-completion-verified");
      },
    });

    log("handle-upload-finished");
    return NextResponse.json(response);
  } catch (error) {
    log("handle-upload-failed", { errorName: error instanceof Error ? error.name : "UnknownError" });
    console.error("Learner photo upload authorization failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Photo upload could not be started." },
      { status: 400 },
    );
  }
}
