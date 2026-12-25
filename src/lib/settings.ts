import { prisma } from "./db";

export const OFFICIAL_REPORT_MOTTO = "Education is an investment";

export type PublicSettings = {
  school_name: string;
  motto: string;
  location: string;
  phone: string;
  email: string;
  whatsapp: string;
  map_url: string;
  youtube: string;
  tiktok: string;
  facebook: string;
  logo_path: string;
};

const FALLBACK: PublicSettings = {
  school_name: "Lords Care Junior School",
  motto: OFFICIAL_REPORT_MOTTO,
  location: "Kyenjojo, Uganda",
  phone: "",
  email: "",
  whatsapp: "",
  map_url: "https://maps.google.com/?q=Kyenjojo,Uganda",
  youtube: "",
  tiktok: "",
  facebook: "",
  logo_path: "/logo.png",
};

export async function getAllSettings(): Promise<Record<string, string>> {
  try {
    const rows = await prisma.schoolSetting.findMany();
    const out: Record<string, string> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  } catch {
    return {};
  }
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const raw = await getAllSettings();
  const merged: PublicSettings = { ...FALLBACK };
  for (const key of Object.keys(FALLBACK) as (keyof PublicSettings)[]) {
    const v = raw[key];
    if (typeof v === "string" && v !== "") merged[key] = v;
  }
  return merged;
}