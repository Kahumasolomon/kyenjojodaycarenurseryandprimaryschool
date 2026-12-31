import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
    if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "This reset request is invalid or expired. Start recovery again." }, { status: 400 });
    if (password.length < 8 || password.length > 1024) return NextResponse.json({ error: "Use a password with at least 8 characters." }, { status: 400 });
    if (password !== confirmPassword) return NextResponse.json({ error: "The passwords do not match." }, { status: 400 });

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash }, select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { role: true, status: true } } } });
    const now = new Date();
    if (!record || record.usedAt || record.expiresAt <= now || record.user.role !== "PARENT" || record.user.status !== "ACTIVE") {
      return NextResponse.json({ error: "This reset request is invalid or expired. Start recovery again." }, { status: 400 });
    }
    const passwordHash = await hashPassword(password);
    const changed = await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
      if (claimed.count !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: record.userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } });
      return true;
    });
    if (!changed) return NextResponse.json({ error: "This reset request has already been used or expired. Start recovery again." }, { status: 400 });
    return NextResponse.json({ success: true, message: "Your password has been updated. Sign in with your new password." });
  } catch (error) {
    console.error("Mobile password reset failed:", error);
    return NextResponse.json({ error: "We could not update your password. Please try again." }, { status: 500 });
  }
}
