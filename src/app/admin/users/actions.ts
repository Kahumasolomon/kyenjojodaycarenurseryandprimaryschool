"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function resetPasswordAction(formData: FormData) {
  const admin = await requireAdmin();

  const userId = String(formData.get("userId") || "");
  const newPassword = String(formData.get("newPassword") || "");

  if (!userId || !newPassword || newPassword.length < 6) return;

  try {
    const passwordHash = await hashPassword(newPassword);
    const user = await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    
    // LOG THE ACTION
    await logAction(admin.id, "RESET_PASSWORD", `Reset password for ${user.name} (${user.email})`);
    revalidatePath("/admin/users");
  } catch (error) {
    console.error("Failed to reset password", error);
  }
}