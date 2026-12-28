import { randomUUID } from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PROFILE_PHOTO_BYTES = 100 * 1024;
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

function isJpeg(bytes: Uint8Array) {
  return bytes.length >= 4 &&
    bytes[0] === 0xff && bytes[1] === 0xd8 &&
    bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

function safeDiagnosticValue(value: unknown): string | number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return undefined;
  return value
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted-url]")
    .replace(/\b(bearer|token|secret|authorization)\s*[:=]?\s*[^\s,;]+/gi, "$1=[redacted]")
    .replace(/([?&](?:token|signature|sig|sv|authorization)=)[^&\s]+/gi, "$1[redacted]")
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[redacted-token]")
    .slice(0, 240);
}

function getUploadErrorDiagnostics(error: unknown): Record<string, string | number> {
  const current = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const cause = current.cause && typeof current.cause === "object"
    ? current.cause as Record<string, unknown>
    : {};
  const diagnostics: Record<string, string | number> = {};
  const fields: Array<[string, unknown]> = [
    ["errorName", current.name],
    ["errorMessage", current.message],
    ["errorCode", current.code],
    ["errorStatus", current.status],
    ["errorStatusCode", current.statusCode],
    ["causeName", cause.name],
    ["causeMessage", cause.message],
    ["causeCode", cause.code],
    ["causeStatus", cause.status],
    ["causeStatusCode", cause.statusCode],
  ];
  for (const [key, value] of fields) {
    const safeValue = safeDiagnosticValue(value);
    if (safeValue !== undefined) diagnostics[key] = safeValue;
  }
  if (!diagnostics.errorName) diagnostics.errorName = "UnknownError";
  return diagnostics;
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

  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "image/jpeg") {
    log("rejected-content-type");
    return NextResponse.json({ error: "Profile photos must be JPEG images." }, { status: 415 });
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_PROFILE_PHOTO_BYTES) {
    log("rejected-content-length", { declaredLength });
    return NextResponse.json({ error: "The profile photo must be 100 KB or smaller." }, { status: 413 });
  }

  let user;
  try {
    log("authorization-started");
    const authStartedAt = Date.now();
    user = await withTimeout(getCurrentUser(), AUTH_TIMEOUT_MS);
    log("authorization-finished", { authElapsedMs: Date.now() - authStartedAt, authenticated: user ? 1 : 0 });
  } catch (error) {
    const timedOut = error instanceof Error && error.message === AUTH_TIMEOUT_MARKER;
    log(timedOut ? "authorization-timeout" : "authorization-failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: timedOut ? "Checking your sign-in took too long. Please try again." : "Your account could not be verified." },
      { status: timedOut ? 504 : 401 },
    );
  }

  if (!user || user.role === "LEARNER") {
    log("authorization-rejected");
    return NextResponse.json({ error: "Sign in with an eligible school account." }, { status: 401 });
  }

  try {
    log("request-body-read-started");
    const bytes = new Uint8Array(await request.arrayBuffer());
    log("request-body-read-finished", { fileSize: bytes.byteLength });

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_PROFILE_PHOTO_BYTES) {
      return NextResponse.json({ error: "The profile photo must be between 1 byte and 100 KB." }, { status: 413 });
    }
    if (!isJpeg(bytes)) {
      return NextResponse.json({ error: "The uploaded file is not a valid JPEG image." }, { status: 415 });
    }

    const pathname = `profile-photos/${user.id}/profile-photo.jpg`;
    log("blob-upload-started", { fileSize: bytes.byteLength });
    const blob = await put(pathname, Buffer.from(bytes), {
      access: "private",
      addRandomSuffix: true,
      contentType: "image/jpeg",
    });
    log("blob-upload-finished", { fileSize: bytes.byteLength });
    const deliveryUrl = `/api/profile/photo/file?pathname=${encodeURIComponent(blob.pathname)}`;
    return NextResponse.json({ url: deliveryUrl });
  } catch (error) {
    log("upload-failed", getUploadErrorDiagnostics(error));
    return NextResponse.json({
      error: "The photo could not be uploaded to storage. Your current profile photo has not changed. Please try again. Reference: " + requestId,
      referenceId: requestId,
    }, { status: 502 });
  }
}
