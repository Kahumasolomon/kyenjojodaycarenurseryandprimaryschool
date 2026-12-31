import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Your session has expired. Please sign in again." }, {
        status: 401,
        headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
      });
    }

    const modulesByRole: Record<string, string[]> = {
      ADMIN: ["admin", "messages"],
      TEACHER: ["teacher", "messages"],
      PARENT: ["parent", "messages"],
      BURSAR: ["bursar", "messages"],
      GATEKEEPER: ["gatekeeper"],
      LEARNER: ["learner"],
      OTHER_STAFF: ["messages"],
      SUB_ADMIN: ["messages"],
    };

    let isHeadTeacher = false;
    if (user.role === "TEACHER") {
      const profile = await prisma.teacherProfile.findUnique({
        where: { userId: user.id },
        select: { isHeadTeacher: true },
      });
      isHeadTeacher = Boolean(profile?.isHeadTeacher);
    }

    const communicationPermissions = user.role === "SUB_ADMIN"
      ? (await prisma.subAdminPermission.findMany({
          where: { userId: user.id },
          select: { permission: true },
          orderBy: { permission: "asc" },
        })).map((item) => item.permission)
      : [];

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      modules: modulesByRole[user.role] ?? [],
      isHeadTeacher,
      communicationPermissions,
    }, {
      headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
    });
  } catch {
    return NextResponse.json({ error: "We could not load your account details. Please try again." }, {
      status: 503,
      headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
    });
  }
}
