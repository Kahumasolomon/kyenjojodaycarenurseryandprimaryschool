import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }

  const portalPath = user.role === "ADMIN" ? "/admin" :
    user.role === "BURSAR" ? "/bursar" :
    user.role === "TEACHER" ? "/teacher" :
    user.role === "GATEKEEPER" ? "/gatekeeper" :
    user.role === "OTHER_STAFF" || user.role === "SUB_ADMIN" ? "/messages" :
    user.role === "LEARNER" ? "/learner" : "/parent";

  return NextResponse.json(
    { user: { name: user.name, role: user.role, portalPath } },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
