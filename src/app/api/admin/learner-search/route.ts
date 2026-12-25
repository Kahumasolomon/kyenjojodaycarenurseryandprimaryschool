import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "").trim();
  const departureMode = params.get("mode") === "departure";
  const permission = params.get("permission") || "ALL";

  if (!departureMode && query.length < 2) {
    return NextResponse.json({ learners: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const searchWhere = query.length >= 2 ? {
    OR: [
      { firstName: { contains: query, mode: "insensitive" as const } },
      { middleName: { contains: query, mode: "insensitive" as const } },
      { lastName: { contains: query, mode: "insensitive" as const } },
      { admissionNo: { contains: query, mode: "insensitive" as const } },
      { classLevel: { contains: query, mode: "insensitive" as const } },
      { stream: { contains: query, mode: "insensitive" as const } },
    ],
  } : {};

  const where = {
    ...searchWhere,
    ...(departureMode && permission === "APPROVED" ? { canGoHomeAlone: true } : {}),
    ...(departureMode && permission === "NOT_APPROVED" ? { canGoHomeAlone: false } : {}),
  };

  const [learners, totalCount, approvedCount] = await Promise.all([
    prisma.learnerProfile.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        admissionNo: true,
        classLevel: true,
        stream: true,
        canGoHomeAlone: true,
      },
      orderBy: [{ classLevel: "asc" }, { firstName: "asc" }, { lastName: "asc" }],
      take: 30,
    }),
    departureMode ? prisma.learnerProfile.count() : Promise.resolve(0),
    departureMode ? prisma.learnerProfile.count({ where: { canGoHomeAlone: true } }) : Promise.resolve(0),
  ]);

  return NextResponse.json(
    { learners, totalCount, approvedCount },
    { headers: { "Cache-Control": "no-store" } }
  );
}
