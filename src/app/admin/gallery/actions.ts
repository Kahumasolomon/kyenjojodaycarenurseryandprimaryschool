"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { put } from "@vercel/blob";
import crypto from "crypto";

export type GalleryState = { error: string | null; success: boolean };

export async function createPhotoAction(_prev: GalleryState, fd: FormData): Promise<GalleryState> {
  await requireAdmin();
  const caption = String(fd.get("caption") || "").trim();
  const file = fd.get("photo") as File | null;

  if (!caption) return { error: "Caption is required.", success: false };
  if (!file || file.size === 0) return { error: "Photo is required.", success: false };
  
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) return { error: "Invalid image type.", success: false };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be < 5MB.", success: false };

  try {
    const ext = file.name.split('.').pop() || "jpg";
    const filename = `gallery-${crypto.randomBytes(8).toString("hex")}.${ext}`;
    
    // Upload to Vercel Blob
    const blob = await put(filename, file, { access: 'public' });
    
    await prisma.galleryPhoto.create({ data: { caption, imagePath: blob.url } });
  } catch (e: any) {
    return { error: e.message || "Could not save photo.", success: false };
  }
  
  revalidatePath("/admin/gallery");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function deletePhotoAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  if (id) await prisma.galleryPhoto.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/gallery");
  revalidatePath("/");
  redirect("/admin/gallery");
}