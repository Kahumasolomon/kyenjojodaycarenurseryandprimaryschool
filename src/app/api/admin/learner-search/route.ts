import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const query = (request.nextUrl.searchParams.get("q") || "").trim();
  if (query.length < 2) {
    return NextResponse.json({ learners: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const learners = await prisma.learnerProfile.findMany({
    where: {
      OR: [
        { firstName: { contains: query, mode: "insensitive" } },
        { lastName: { contains: query, mode: "insensitive" } },
        { admissionNo: { contains: query, mode: "insensitive" } },
        { classLevel: { contains: query, mode: "insensitive" } },
        { stream: { contains: query, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      admissionNo: true,
      classLevel: true,
      stream: true,
    },
    orderBy: [{ classLevel: "asc" }, { firstName: "asc" }, { lastName: "asc" }],
    take: 30,
  });

  return NextResponse.json({ learners }, { headers: { "Cache-Control": "no-store" } });
}
