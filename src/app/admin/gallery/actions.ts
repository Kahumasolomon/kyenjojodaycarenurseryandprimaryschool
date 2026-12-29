"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { del, put } from "@vercel/blob";
import crypto from "crypto";

export type GalleryState = { error: string | null; success: boolean };

function refreshGallery() {
  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  revalidatePath("/");
}

export async function createPhotoAction(_prev: GalleryState, fd: FormData): Promise<GalleryState> {
  await requireAdmin();
  const caption = String(fd.get("caption") || "").trim();
  const file = fd.get("photo") as File | null;

  if (!caption) return { error: "Caption is required.", success: false };
  if (caption.length > 160) return { error: "Caption must be 160 characters or fewer.", success: false };
  if (!file || file.size === 0) return { error: "Photo is required.", success: false };

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) return { error: "Choose a JPG, PNG or WebP image.", success: false };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be 5 MB or smaller.", success: false };

  try {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filename = `gallery-${crypto.randomBytes(8).toString("hex")}.${ext}`;
    // The connected Blob store is private, so the upload access must also be private.
    const blob = await put(filename, file, { access: "private" });
    await prisma.galleryPhoto.create({ data: { caption, imagePath: blob.url } });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save photo.", success: false };
  }

  refreshGallery();
  return { error: null, success: true };
}

export async function updatePhotoCaptionAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  const caption = String(fd.get("caption") || "").trim();
  if (!id || !caption || caption.length > 160) redirect("/admin/gallery?error=caption");
  await prisma.galleryPhoto.update({ where: { id }, data: { caption } });
  refreshGallery();
  redirect("/admin/gallery?updated=1");
}

export async function deletePhotoAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  if (!id) redirect("/admin/gallery?error=delete");

  const photo = await prisma.galleryPhoto.findUnique({ where: { id } });
  if (!photo) redirect("/admin/gallery?error=missing");

  try {
    // Remove the stored image first; keep the database record if storage deletion fails.
    await del(photo.imagePath);
    await prisma.galleryPhoto.delete({ where: { id } });
  } catch {
    redirect("/admin/gallery?error=storage");
  }

  refreshGallery();
  redirect("/admin/gallery?deleted=1");
}
