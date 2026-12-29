import { NextResponse } from "next/server";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSettings();
  return NextResponse.json({
    school_name: settings.school_name,
    motto: settings.motto,
    logo_path: settings.logo_path,
  }, { headers: { "Cache-Control": "no-store" } });
}
