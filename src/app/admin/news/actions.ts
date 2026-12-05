"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type NewsState = { error: string | null; success: boolean };

type ParseResult = 
  | { success: true; data: { title: string; summary: string; body: string | null; publishedAt: Date; isPlaceholder: boolean } }
  | { success: false; error: string };

function parse(formData: FormData): ParseResult {
  const title = String(formData.get("title") || "").trim();
  const summary = String(formData.get("summary") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const publishedAtRaw = String(formData.get("publishedAt") || "");
  const isPlaceholder = formData.get("isPlaceholder") === "on";

  if (!title || title.length > 200) return { success: false, error: "Title is required (max 200 chars)." };
  if (!summary || summary.length > 500) return { success: false, error: "Summary is required (max 500 chars)." };
  const publishedAt = new Date(publishedAtRaw);
  if (isNaN(publishedAt.getTime())) return { success: false, error: "Invalid publish date." };

  return {
    success: true,
    data: { title, summary, body: body || null, publishedAt, isPlaceholder },
  };
}

export async function createNewsAction(_prev: NewsState, formData: FormData): Promise<NewsState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error, success: false };

  try {
    await prisma.newsItem.create({ data: parsed.data });
  } catch {
    return { error: "Could not save.", success: false };
  }
  revalidatePath("/admin/news");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function updateNewsAction(_prev: NewsState, formData: FormData): Promise<NewsState> {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return { error: "Missing id.", success: false };
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error, success: false };

  try {
    await prisma.newsItem.update({ where: { id }, data: parsed.data });
  } catch {
    return { error: "Could not update.", success: false };
  }
  revalidatePath("/admin/news");
  revalidatePath("/");
  return { error: null, success: true };
}

export async function deleteNewsAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) {
    await prisma.newsItem.delete({ where: { id } }).catch(() => {});
  }
  revalidatePath("/admin/news");
  revalidatePath("/");
  redirect("/admin/news");
}