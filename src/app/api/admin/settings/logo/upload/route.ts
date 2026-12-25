import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Logo storage is not configured. Please contact the school administrator." },
      { status: 503 },
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid logo upload request." }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        await requireAdmin();

        if (!pathname.startsWith("school-branding/") || pathname.includes("..") || pathname.includes("\\")) {
          throw new Error("Invalid school logo path.");
        }

        return {
          access: "public",
          addRandomSuffix: true,
          allowedContentTypes: ALLOWED_LOGO_TYPES,
          maximumSizeInBytes: MAX_LOGO_BYTES,
        };
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("School logo upload authorization failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Logo upload could not be started." },
      { status: 400 },
    );
  }
}
