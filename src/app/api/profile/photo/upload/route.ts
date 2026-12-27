import { randomUUID } from "crypto";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

const MAX_PROFILE_PHOTO_BYTES = 100 * 1024;
const ALLOWED_TYPES = ["image/jpeg"];
const AUTH_TIMEOUT_MS = 12_000;
const AUTH_TIMEOUT_MARKER = "PROFILE_PHOTO_AUTH_TIMEOUT";

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(AUTH_TIMEOUT_MARKER)), timeoutMs);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

export async function POST(request: Request) {
  const requestId = request.headers.get("x-vercel-id") || randomUUID();
  const startedAt = Date.now();
  const log = (phase: string, details: Record<string, string | number> = {}) => {
    console.info("[profile-photo-upload]", { requestId, phase, elapsedMs: Date.now() - startedAt, ...details });
  };

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    log("missing-storage-token");
    return NextResponse.json({ error: "Profile photo storage is not configured." }, { status: 503 });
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
        const authStartedAt = Date.now();
        let user;
        try {
          user = await withTimeout(getCurrentUser(), AUTH_TIMEOUT_MS);
        } catch (error) {
          if (error instanceof Error && error.message === AUTH_TIMEOUT_MARKER) {
            log("authorization-timeout", { authElapsedMs: Date.now() - authStartedAt });
          } else {
            log("authorization-failed", { authElapsedMs: Date.now() - authStartedAt });
          }
          throw error;
        }
        log("authorization-finished", { authElapsedMs: Date.now() - authStartedAt, authenticated: user ? 1 : 0 });
        if (!user || user.role === "LEARNER") throw new Error("Sign in with an eligible school account.");
        if (!pathname.startsWith(`profile-photos/${user.id}/`) || pathname.includes("..") || pathname.includes("\\\\")) {
          throw new Error("Invalid profile photo path.");
        }
        return {
          access: "public",
          addRandomSuffix: true,
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_PROFILE_PHOTO_BYTES,
          tokenPayload: JSON.stringify({ userId: user.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        log("blob-completion-started");
        try {
          const payload = JSON.parse(tokenPayload || "null") as { userId?: string } | null;
          if (!payload?.userId || !blob.pathname.startsWith(`profile-photos/${payload.userId}/`)) {
            throw new Error("Profile photo ownership could not be verified.");
          }
          // The signed upload token already enforces JPEG and the 100 KB cap.
          // Avoid an additional storage HEAD request in the completion path.
          if (!ALLOWED_TYPES.includes(blob.contentType.split(";")[0].toLowerCase())) {
            throw new Error("Profile photos must be JPEG images no larger than 100 KB.");
          }
          log("blob-completion-verified");
        } catch (error) {
          log("blob-completion-rejected", { errorName: error instanceof Error ? error.name : "UnknownError" });
          throw error;
        }
      },
    });
    log("handle-upload-finished");
    return NextResponse.json(response);
  } catch (error) {
    const timedOut = error instanceof Error && error.message === AUTH_TIMEOUT_MARKER;
    log(timedOut ? "authorization-timeout" : "handle-upload-failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    const message = timedOut
      ? "Checking your sign-in took too long. Please try again. Your current photo has not changed."
      : error instanceof Error ? error.message : "Photo upload failed.";
    return NextResponse.json({ error: message }, { status: timedOut ? 504 : 400 });
  }
}
