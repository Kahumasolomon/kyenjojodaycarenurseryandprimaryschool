"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type ProfilePhotoState = { error: string | null; success: boolean; cleanupUrl?: string };

function getOwnedProfilePhotoPathname(photoUrl: string, userId: string): string | null {
  try {
    const url = new URL(photoUrl, "https://school.invalid");
    let pathname = "";
    if (url.pathname === "/api/profile/photo/file") {
      pathname = url.searchParams.get("pathname") || "";
    } else if (url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com")) {
      pathname = decodeURIComponent(url.pathname.startsWith("/") ? url.pathname.slice(1) : url.pathname);
    } else {
      return null;
    }
    const segments = pathname.split("/");
    if (segments.length !== 3 || segments[0] !== "profile-photos" || segments[1] !== userId ||
      !segments[2] || segments.some((segment) => segment === "." || segment === ".." || segment.includes(String.fromCharCode(92)))) return null;
    return pathname;
  } catch {
    return null;
  }
}

export async function saveProfilePhotoAction(photoUrl: string): Promise<ProfilePhotoState> {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return { error: "Sign in with an eligible school account.", success: false };

  const nextPathname = getOwnedProfilePhotoPathname(photoUrl, user.id);
  if (!nextPathname || !photoUrl.startsWith("/api/profile/photo/file?")) {
    return { error: "That photo does not belong to your account.", success: false };
  }

  const next = `/api/profile/photo/file?pathname=${encodeURIComponent(nextPathname)}`;
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { photoUrl: true } });
  if (!current) return { error: "Your account could not be found.", success: false };

  try {
    await prisma.user.update({ where: { id: user.id }, data: { photoUrl: next } });
  } catch {
    try { await del(nextPathname, { access: "private" }); } catch (cleanupError) {
      console.error("Could not clean up an unsaved profile photo", cleanupError);
    }
    return { error: "Your new photo could not be saved. Your current photo has been kept.", success: false };
  }

  // Return immediately after the database switch. The client starts cleanup
  // as a separate request so storage deletion cannot hold up the user's save.
  revalidatePath("/account/profile");
  revalidatePath("/messages");
  revalidatePath("/admin/users");
  return {
    error: null,
    success: true,
    cleanupUrl: current.photoUrl && current.photoUrl !== next ? current.photoUrl : undefined,
  };
}

export async function cleanupPreviousProfilePhotoAction(photoUrl: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const previousPathname = getOwnedProfilePhotoPathname(photoUrl, user.id);
  if (!previousPathname) return;

  // A newer upload may already have replaced this URL in another tab.
  // Never delete the currently active profile photo.
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { photoUrl: true } });
  if (!current || getOwnedProfilePhotoPathname(current.photoUrl || "", user.id) === previousPathname) return;

  try {
    await del(previousPathname, { access: "private" });
  } catch (error) {
    console.error("Previous profile photo cleanup failed for user", user.id, error);
  }
}
