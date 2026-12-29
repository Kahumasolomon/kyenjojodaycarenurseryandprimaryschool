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
  const schoolName = String(formData.get("school_name") || "").trim();
  if (!schoolName || schoolName.length > 180) return { error: "Enter a school name (maximum 180 characters)." };

  const aboutRaw = String(formData.get("about_sections") || "[]");
  let aboutSections: { id: string; title: string; content: string }[];
  try {
    const parsed = JSON.parse(aboutRaw);
    if (!Array.isArray(parsed) || parsed.length > 20) throw new Error("Invalid sections");
    aboutSections = parsed.map((item, index) => ({
      id: typeof item?.id === "string" ? item.id.slice(0, 80) : `section-${index + 1}`,
      title: typeof item?.title === "string" ? item.title.trim().slice(0, 100) : "",
      content: typeof item?.content === "string" ? item.content.trim().slice(0, 12000) : "",
    })).filter((item) => item.title);
  } catch {
    return { error: "The About Us sections could not be saved. Please review them and try again." };
  }

  try {
    for (const [key, value] of formData.entries()) {
      if (!ALLOWED_KEYS.has(key)) continue;
      const str = String(value).trim();
      await prisma.schoolSetting.upsert({
        where: { key }, update: { value: str }, create: { key, value: str },
      });
    }
    await prisma.schoolSetting.upsert({
      where: { key: "about_sections" },
      update: { value: JSON.stringify(aboutSections) },
      create: { key: "about_sections", value: JSON.stringify(aboutSections) },
    });
  } catch { return { error: "Could not save. Try again." }; }

  revalidatePath("/", "layout");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}
