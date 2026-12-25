import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionTimeRemainingMs, refreshSessionActivity } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!cookies().get("lc_session")?.value) {
    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  const remainingMs = await getSessionTimeRemainingMs();
  if (remainingMs === null) {
    return NextResponse.json({ active: false }, {
      status: 401,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  return NextResponse.json({ active: true, remainingMs }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST() {
  const refreshed = await refreshSessionActivity();
  if (!refreshed) {
    return NextResponse.json({ active: false }, {
      status: 401,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  return NextResponse.json({ active: true }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
