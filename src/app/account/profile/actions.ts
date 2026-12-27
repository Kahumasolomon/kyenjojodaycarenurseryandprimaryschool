"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type ProfilePhotoState = { error: string | null; success: boolean };

export async function saveProfilePhotoAction(photoUrl: string): Promise<ProfilePhotoState> {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return { error: "Sign in with an eligible school account.", success: false };

  let next: URL;
  try {
    next = new URL(photoUrl);
  } catch {
    return { error: "The uploaded photo URL is invalid.", success: false };
  }

  const ownedPrefix = `/profile-photos/${user.id}/`;
  if (next.protocol !== "https:" || !next.hostname.endsWith(".public.blob.vercel-storage.com") ||
      !next.pathname.startsWith(ownedPrefix) || next.pathname.includes("..")) {
    return { error: "That photo does not belong to your account.", success: false };
  }

  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { photoUrl: true } });
  if (!current) return { error: "Your account could not be found.", success: false };

  try {
    await prisma.user.update({ where: { id: user.id }, data: { photoUrl: next.toString() } });
  } catch {
    try { await del(next.toString()); } catch (cleanupError) {
      console.error("Could not clean up an unsaved profile photo", cleanupError);
    }
    return { error: "Your new photo could not be saved. Your current photo has been kept.", success: false };
  }

  if (current.photoUrl && current.photoUrl !== next.toString()) {
    try {
      const previous = new URL(current.photoUrl);
      if (previous.protocol === "https:" && previous.hostname.endsWith(".public.blob.vercel-storage.com") &&
          previous.pathname.startsWith(ownedPrefix) && !previous.pathname.includes("..")) {
        await del(current.photoUrl);
      }
    } catch (cleanupError) {
      console.error("Previous profile photo cleanup failed for user", user.id, cleanupError);
    }
  }

  revalidatePath("/account/profile");
  revalidatePath("/messages");
  revalidatePath("/admin/users");
  return { error: null, success: true };
}
