"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type ProfilePhotoState = { error: string | null; success: boolean; cleanupUrl?: string };

function isOwnedProfilePhoto(photoUrl: string, userId: string) {
  try {
    const url = new URL(photoUrl);
    return url.protocol === "https:" &&
      url.hostname.endsWith(".public.blob.vercel-storage.com") &&
      url.pathname.startsWith(`/profile-photos/${userId}/`) &&
      !url.pathname.includes("..");
  } catch {
    return false;
  }
}

export async function saveProfilePhotoAction(photoUrl: string): Promise<ProfilePhotoState> {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return { error: "Sign in with an eligible school account.", success: false };

  if (!isOwnedProfilePhoto(photoUrl, user.id)) {
    return { error: "That photo does not belong to your account.", success: false };
  }

  const next = new URL(photoUrl).toString();
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { photoUrl: true } });
  if (!current) return { error: "Your account could not be found.", success: false };

  try {
    await prisma.user.update({ where: { id: user.id }, data: { photoUrl: next } });
  } catch {
    try { await del(next); } catch (cleanupError) {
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
  if (!user || user.role === "LEARNER" || !isOwnedProfilePhoto(photoUrl, user.id)) return;

  // A newer upload may already have replaced this URL in another tab.
  // Never delete the currently active profile photo.
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { photoUrl: true } });
  if (!current || current.photoUrl === new URL(photoUrl).toString()) return;

  try {
    await del(photoUrl);
  } catch (error) {
    console.error("Previous profile photo cleanup failed for user", user.id, error);
  }
}
