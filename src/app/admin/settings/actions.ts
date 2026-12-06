"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const ALLOWED_KEYS = new Set([
  "school_name", "motto", "location", "phone", "email", "whatsapp",
  "map_url", "youtube", "tiktok", "facebook", "logo_path",
]);

export type SettingsState = { error: string | null };

export async function saveSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireAdmin();

  try {
    for (const [key, value] of formData.entries()) {
      if (!ALLOWED_KEYS.has(key)) continue;
      const str = String(value).trim();
      await prisma.schoolSetting.upsert({
        where: { key },
        update: { value: str },
        create: { key, value: str },
      });
    }
  } catch {
    return { error: "Could not save. Try again." };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/");
  redirect("/admin/settings?saved=1");
}