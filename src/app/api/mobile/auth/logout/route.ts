import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ success: true }, {
      headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
    });
  } catch {
    return NextResponse.json({ error: "We could not sign you out completely. Please try again." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
