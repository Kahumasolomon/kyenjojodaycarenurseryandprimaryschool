"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export type StaffState = { error: string | null; success: boolean };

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
    await logAction(admin.id, "RESET_PASSWORD", `Reset password for ${user.name} (${user.email})`);
    revalidatePath("/admin/users");
  } catch (error) {
    console.error("Failed to reset password", error);
  }
}

export async function createStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "");

  if (!name || !email || !password || !role) {
    return { error: "All fields are required.", success: false };
  }

  if (!["ADMIN", "TEACHER", "BURSAR", "GATEKEEPER"].includes(role)) {
    return { error: "Choose a valid staff role.", success: false };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters.", success: false };
  }

  try {
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: role as any },
    });
    await logAction(admin.id, "CREATE_STAFF", `Created ${role} account for ${name} (${email})`);
  } catch (error: any) {
    if (error.code === 'P2002') return { error: "This email is already in use.", success: false };
    return { error: "Could not create user account.", success: false };
  }

  revalidatePath("/admin/users");
  return { error: null, success: true };
}