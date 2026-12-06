"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import crypto from "crypto";

export type DocumentState = { error: string | null; success: boolean };

export async function uploadDocumentAction(_prev: DocumentState, formData: FormData): Promise<DocumentState> {
  await requireAdmin();

  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const audience = String(formData.get("audience") || "PUBLIC");
  const file = formData.get("file") as File | null;

  if (!title || !file || file.size === 0) {
    return { error: "Title and file are required.", success: false };
  }

  if (file.size > 10 * 1024 * 1024) {
    return { error: "File must be less than 10MB.", success: false };
  }

  try {
    const ext = file.name.split('.').pop()?.toUpperCase() || "FILE";
    const filename = `documents/${crypto.randomBytes(8).toString("hex")}.${ext.toLowerCase()}`;
    
    const blob = await put(filename, file, { access: 'public' });

    await prisma.document.create({
      data: {
        title,
        description: description || null,
        fileUrl: blob.url,
        fileType: ext,
        audience,
      },
    });
  } catch (error: any) {
    return { error: "Could not upload document.", success: false };
  }

  revalidatePath("/admin/documents");
  revalidatePath("/downloads");
  return { error: null, success: true };
}

export async function deleteDocumentAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.document.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/documents");
  revalidatePath("/downloads");
}