"use server";

import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";

export type ForgotPasswordState = { message: string; error: string | null };

export async function requestPasswordResetAction(
  _prev: ForgotPasswordState, formData: FormData
): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const genericMessage = "If an active parent account uses that email, a recovery link will be sent shortly.";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { message: "", error: "Enter a valid email address." };
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.role !== "PARENT" || user.status !== "ACTIVE") return { message: genericMessage, error: null };

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const count = await prisma.passwordResetToken.count({ where: { userId: user.id, createdAt: { gte: since } } });
    if (count >= 3) return { message: genericMessage, error: null };

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
      }),
    ]);

    const appUrl = process.env.APP_URL;
    if (!appUrl || !/^https?:\/\//i.test(appUrl)) throw new Error("APP_URL is not configured.");
    const resetUrl = new URL("/reset-password", appUrl);
    resetUrl.searchParams.set("token", token);
    await sendPasswordResetEmail(user.email, resetUrl.toString());
    return { message: genericMessage, error: null };
  } catch (error) {
    console.error("Password recovery request failed:", error);
    return { message: "", error: "We could not send a recovery email right now. Please try again later or contact the school office." };
  }
}
