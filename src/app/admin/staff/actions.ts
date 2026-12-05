"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { put } from "@vercel/blob";
import crypto from "crypto";

export type StaffState = { error: string | null; success: boolean };

async function savePhoto(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) throw new Error("Invalid image type. Use JPG, PNG or WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image must be less than 5MB.");

  const ext = file.name.split('.').pop() || "jpg";
  const filename = `staff-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  
  const blob = await put(filename, file, { access: 'public' });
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