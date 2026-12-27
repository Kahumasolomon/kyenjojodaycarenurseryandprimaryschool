import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

const MAX_PROFILE_PHOTO_BYTES = 100 * 1024;
const ALLOWED_TYPES = ["image/jpeg"];

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Profile photo storage is not configured." }, { status: 503 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid photo upload request." }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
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
        const payload = JSON.parse(tokenPayload || "null") as { userId?: string } | null;
        if (!payload?.userId || !blob.pathname.startsWith(`profile-photos/${payload.userId}/`)) {
          throw new Error("Profile photo ownership could not be verified.");
        }
        // The signed upload token already enforces JPEG and the 100 KB cap.
        // Avoid an additional storage HEAD request in the completion path.
        if (!ALLOWED_TYPES.includes(blob.contentType.split(";")[0].toLowerCase())) {
          throw new Error("Profile photos must be JPEG images no larger than 100 KB.");
        }
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("Profile photo upload failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Photo upload failed." }, { status: 400 });
  }
}
