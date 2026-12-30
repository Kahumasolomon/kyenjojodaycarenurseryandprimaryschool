import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Gallery images are intended for the public school website. The underlying Blob
// remains private; this endpoint only serves files referenced by gallery records.
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const id = String(params.id || "");
  if (!id || id.length > 100) return new NextResponse("Not found", { status: 404 });

  const photo = await prisma.galleryPhoto.findUnique({ where: { id }, select: { imagePath: true } });
  if (!photo) return new NextResponse("Not found", { status: 404 });

  try {
    const result = await get(photo.imagePath, { access: "private" });
    if (!result || result.statusCode !== 200) return new NextResponse("Not found", { status: 404 });

    return new NextResponse(result.stream, {
      headers: {
        "Content-Type": result.blob.contentType || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new NextResponse("Image unavailable", { status: 404 });
  }
}
