"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { del, put } from "@vercel/blob";
import crypto from "crypto";

export type GalleryState = { error: string | null; success: boolean };

const MAX_PHOTO_BYTES = 200 * 1024;
function isJpeg(bytes: Uint8Array) { return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9; }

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

  if (file.size > MAX_PHOTO_BYTES) return { error: "Photo must be 200 KB or smaller after compression.", success: false };

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isJpeg(bytes)) return { error: "The compressed photo must be a valid JPEG image.", success: false };
    const filename = `gallery-${crypto.randomBytes(8).toString("hex")}.jpg`;
    // The connected Blob store is private, so the upload access must also be private.
    const blob = await put(filename, Buffer.from(bytes), { access: "private", contentType: "image/jpeg" });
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
