import { NextResponse } from "next/server";
import { refreshSessionActivity } from "@/lib/session";

export async function POST() {
  try {
    const refreshed = await refreshSessionActivity();
    if (!refreshed) {
      return NextResponse.json({ error: "Your session has expired. Please sign in again." }, {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      });
    }

    return NextResponse.json({ success: true, expiresInSeconds: 1800 }, {
      headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
    });
  } catch {
    return NextResponse.json({ error: "We could not refresh your session. Please try again." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
