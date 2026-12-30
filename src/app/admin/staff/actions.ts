"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { put } from "@vercel/blob";
import crypto from "crypto";

export type StaffState = { error: string | null; success: boolean };

const MAX_PHOTO_BYTES = 200 * 1024;
function isJpeg(bytes: Uint8Array) { return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9; }

async function savePhoto(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo must be 200 KB or smaller after compression.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(bytes)) throw new Error("The compressed photo must be a valid JPEG image.");
  const filename = `staff-${crypto.randomBytes(8).toString("hex")}.jpg`;
  const blob = await put(filename, Buffer.from(bytes), { access: "public", contentType: "image/jpeg" });
  return blob.url;
}

type ParseResult = 
  | { success: true; data: { category: string; name: string; title: string; bio: string | null; isPlaceholder: boolean } }
  | { success: false; error: string };

function parse(fd: FormData): ParseResult {
  const category = String(fd.get("category") || "");
  const name = String(fd.get("name") || "").trim();
  const title = String(fd.get("title") || "").trim();
  const bio = String(fd.get("bio") || "").trim();
  const isPlaceholder = fd.get("isPlaceholder") === "on";

  if (!["MANAGEMENT", "TEACHER", "PREFECT"].includes(category)) return { success: false, error: "Invalid category." };
  if (!name || !title) return { success: false, error: "Name and Title are required." };

  return { success: true, data: { category, name, title, bio: bio || null, isPlaceholder } };
}

export async function createStaffAction(_prev: StaffState, fd: FormData): Promise<StaffState> {
  await requireAdmin();
  const parsed = parse(fd);
  if (!parsed.success) return { error: parsed.error, success: false };

  try {
    const photoPath = await savePhoto(fd.get("photo") as File | null);
    await prisma.staffMember.create({ data: { ...parsed.data, photoPath } });
  } catch (e: any) {
    return { error: e.message || "Could not save.", success: false };
  }
  revalidatePath("/admin/staff");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function updateStaffAction(_prev: StaffState, fd: FormData): Promise<StaffState> {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  if (!id) return { error: "Missing id.", success: false };
  const parsed = parse(fd);
  if (!parsed.success) return { error: parsed.error, success: false };

  try {
    const existing = await prisma.staffMember.findUnique({ where: { id } });
    let photoPath = existing?.photoPath;
    const newPhoto = await savePhoto(fd.get("photo") as File | null);
    if (newPhoto) photoPath = newPhoto;

    await prisma.staffMember.update({ where: { id }, data: { ...parsed.data, photoPath } });
  } catch (e: any) {
    return { error: e.message || "Could not update.", success: false };
  }
  revalidatePath("/admin/staff");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function deleteStaffAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  if (id) await prisma.staffMember.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/staff");
  revalidatePath("/");
  redirect("/admin/staff");
}