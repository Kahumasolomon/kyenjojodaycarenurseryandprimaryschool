"use server";

import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { destroySession, getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";

export async function changeParentPasswordAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw new Error("Complete all password fields.");
  }
  if (newPassword.length < 8) throw new Error("The new password must be at least 8 characters.");
  if (newPassword !== confirmPassword) throw new Error("The new passwords do not match.");
  if (newPassword === currentPassword) throw new Error("Choose a password you have not used for this account.");

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true, status: true },
  });
  if (!account || account.status !== "ACTIVE" || !(await verifyPassword(currentPassword, account.passwordHash))) {
    throw new Error("The current password is incorrect.");
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  await destroySession();
  redirect("/login?passwordChanged=1");
}
