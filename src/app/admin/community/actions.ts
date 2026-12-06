"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import crypto from "crypto";

export type CommunityState = { error: string | null; success: boolean };

export async function createProfileAction(_prev: CommunityState, formData: FormData): Promise<CommunityState> {
  await requireAdmin();

  const type = String(formData.get("type") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const file = formData.get("photo") as File | null;

  if (!type || !name || !title) {
    return { error: "Type, Name, and Title are required.", success: false };
  }

  let photoUrl = null;

  if (file && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: "Image must be under 5MB.", success: false };
    try {
      const ext = file.name.split('.').pop() || "jpg";
      const filename = `community-${crypto.randomBytes(8).toString("hex")}.${ext}`;
      const blob = await put(filename, file, { access: 'public' });
      photoUrl = blob.url;
    } catch (err) {
      return { error: "Failed to upload photo.", success: false };
    }
  }

  try {
    await prisma.communityProfile.create({
      data: { type, name, title, bio: bio || null, photoUrl },
    });
  } catch (error) {
    return { error: "Could not save profile.", success: false };
  }

  revalidatePath("/admin/community");
  revalidatePath("/pta");
  revalidatePath("/prefects");
  return { error: null, success: true };
}

export async function deleteProfileAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.communityProfile.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/community");
  revalidatePath("/pta");
  revalidatePath("/prefects");
}