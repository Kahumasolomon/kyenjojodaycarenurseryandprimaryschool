import { prisma } from "./db";
import { DEFAULT_ABOUT_SECTIONS, type AboutSection } from "./school-content";

export type PublicSettings = {
  school_name: string; motto: string; location: string; phone: string; email: string;
  whatsapp: string; map_url: string; youtube: string; tiktok: string; facebook: string;
  logo_path: string; about_sections: AboutSection[];
};

export const DEFAULT_ABOUT_SECTIONS: AboutSection[] = [
  { id: "about-school", title: "About the School", content: "" },
  { id: "history", title: "Our History", content: "" },
  { id: "vision", title: "Our Vision", content: "" },
  { id: "mission", title: "Our Mission", content: "" },
  { id: "values", title: "Our Core Values", content: "" },
  { id: "approach", title: "Our Educational Approach", content: "" },
  { id: "why-choose-us", title: "Why Choose Our School?", content: "" },
];

const FALLBACK = {
  school_name: "Kyenjojo Daycare Nursery and Primary School",
  motto: "Education is an Investment",
  location: "Kyenjojo, Uganda",
  phone: "", email: "", whatsapp: "",
  map_url: "https://maps.google.com/?q=Kyenjojo,Uganda",
  youtube: "", tiktok: "", facebook: "", logo_path: "/logo.png",
};

export async function getAllSettings(): Promise<Record<string, string>> {
  try {
    const rows = await prisma.schoolSetting.findMany();
    const out: Record<string, string> = {};
    for (const row of rows) out[row.key] = row.value;
    return out;
  } catch { return {}; }
}

function parseAboutSections(value?: string): AboutSection[] {
  if (!value) return DEFAULT_ABOUT_SECTIONS;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return DEFAULT_ABOUT_SECTIONS;
    return parsed.filter((item) => item && typeof item === "object")
      .map((item, index) => ({
        id: typeof item.id === "string" && item.id ? item.id : `section-${index + 1}`,
        title: typeof item.title === "string" ? item.title.slice(0, 100) : "",
        content: typeof item.content === "string" ? item.content.slice(0, 12000) : "",
      })).filter((item) => item.title.trim()).slice(0, 20);
  } catch { return DEFAULT_ABOUT_SECTIONS; }
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const raw = await getAllSettings();
  const merged: PublicSettings = { ...FALLBACK, about_sections: parseAboutSections(raw.about_sections) };
  for (const key of Object.keys(FALLBACK) as (keyof typeof FALLBACK)[]) {
    const value = raw[key];
    if (key === "motto" && typeof value === "string") merged.motto = value;
    else if (typeof value === "string" && value !== "") merged[key] = value;
  }
  return merged;
}
