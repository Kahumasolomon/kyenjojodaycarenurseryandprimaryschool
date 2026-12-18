"use server";

import { createHash } from "crypto";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export type ResetPasswordState = { error: string | null };

export async function resetPasswordAction(
  _prev: ResetPasswordState, formData: FormData
): Promise<ResetPasswordState> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirmPassword") || "");
  if (!/^[a-f0-9]{64}$/.test(token)) return { error: "This reset link is invalid or expired. Request a new one." };
  if (password.length < 8) return { error: "Your new password must be at least 8 characters." };
  if (password !== confirm) return { error: "The passwords do not match." };

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash }, include: { user: true } });
  if (!record || record.usedAt || record.expiresAt <= new Date() || record.user.role !== "PARENT" || record.user.status !== "ACTIVE") {
    return { error: "This reset link is invalid or expired. Request a new one." };
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();
  const changed = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return false;

    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: record.userId } });
    await tx.passwordResetToken.deleteMany({
      where: { userId: record.userId, id: { not: record.id } },
    });
    return true;
  });

  if (!changed) return { error: "This reset link has already been used or expired. Request a new one." };
  cookies().delete("lc_session");
  redirect("/login?passwordReset=1");
}
