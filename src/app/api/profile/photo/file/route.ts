import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function storedPathname(photoUrl: string | null, ownerId: string): string | null {
  if (!photoUrl) return null;
  try {
    const url = new URL(photoUrl, "https://school.invalid");
    let pathname = "";
    if (url.pathname === "/api/profile/photo/file") {
      pathname = url.searchParams.get("pathname") || "";
    } else if (url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com")) {
      const rawPath = url.pathname.startsWith("/") ? url.pathname.slice(1) : url.pathname;
      pathname = decodeURIComponent(rawPath);
    } else {
      return null;
    }
    const parts = pathname.split("/");
    if (parts.length !== 3 || parts[0] !== "profile-photos" || parts[1] !== ownerId ||
      !parts[2] || parts.some((part) => part === "." || part === ".." || part.includes(String.fromCharCode(92)))) return null;
    return pathname;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const viewer = await getCurrentUser().catch(() => null);
  if (!viewer) return NextResponse.json({ error: "Sign in to view profile photos." }, { status: 401 });

  const pathname = new URL(request.url).searchParams.get("pathname");
  if (!pathname || pathname.length > 512) return new NextResponse("Not found", { status: 404 });
  const parts = pathname.split("/");
  if (parts.length !== 3 || parts[0] !== "profile-photos" || !parts[1] || !parts[2] ||
      parts.some((part) => part === "." || part === ".." || part.includes(String.fromCharCode(92)))) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ownerId = parts[1];
  const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { photoUrl: true } });
  if (!owner || storedPathname(owner.photoUrl, ownerId) !== pathname) return new NextResponse("Not found", { status: 404 });

  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return new NextResponse("Not found", { status: 404 });
    return new Response(result.stream, {
      headers: {
        "Content-Type": result.blob.contentType || "image/jpeg",
        "Cache-Control": "private, no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[profile-photo-delivery] Failed to stream active profile photo", {
      ownerId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return new NextResponse("Profile photo unavailable", { status: 404 });
  }
}
