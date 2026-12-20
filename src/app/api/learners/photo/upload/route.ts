import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Photo storage is not configured. Please contact the school administrator." },
      { status: 503 },
    );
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
        await requireAdmin();

        if (!pathname.startsWith("learners/") || pathname.includes("..") || pathname.includes("\\\\")) {
          throw new Error("Invalid learner photo path.");
        }

        return {
          access: "public",
          addRandomSuffix: true,
          allowedContentTypes: ALLOWED_PHOTO_TYPES,
          maximumSizeInBytes: MAX_PHOTO_BYTES,
        };
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("Learner photo upload authorization failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Photo upload could not be started." },
      { status: 400 },
    );
  }
}
