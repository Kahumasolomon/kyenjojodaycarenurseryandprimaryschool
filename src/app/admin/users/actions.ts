"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export type StaffState = { error: string | null; success: boolean };
export type UserActionState = { error: string | null; success: boolean };

async function verifyAdminPassword(adminId: string, password: string) {
  if (!password) return false;
  const admin = await prisma.user.findUnique({ where: { id: adminId }, select: { passwordHash: true, role: true, status: true } });
  if (!admin || admin.role !== "ADMIN" || admin.status !== "ACTIVE") return false;
  return verifyPassword(password, admin.passwordHash);
}

export async function resetPasswordAction(formData: FormData): Promise<UserActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const adminPassword = String(formData.get("adminPassword") || "");
  if (!userId || newPassword.length < 8) return { error: "Enter a new password with at least 8 characters.", success: false };
  if (!(await verifyAdminPassword(admin.id, adminPassword))) return { error: "Administrator password is incorrect.", success: false };
  if (userId === admin.id) return { error: "Use your account security settings to change your own password.", success: false };

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
    if (!user) return { error: "Account not found. Refresh and try again.", success: false };
    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.auditLog.create({ data: { userId: admin.id, action: "RESET_PASSWORD", details: `Reset password and signed out sessions for ${user.name} (${user.email})` } });
    });
    revalidatePath("/admin/users");
    return { error: null, success: true };
  } catch {
    return { error: "Password could not be changed. No account details were removed.", success: false };
  }
}

export async function updateUserAccountAction(formData: FormData): Promise<UserActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const adminPassword = String(formData.get("adminPassword") || "");
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));
  if (!userId || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid name and email address.", success: false };
  if (!(await verifyAdminPassword(admin.id, adminPassword))) return { error: "Administrator password is incorrect.", success: false };
  if (userId === admin.id) return { error: "Use your profile settings to change your own account details.", success: false };

  try {
    const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, name: true, email: true } });
    if (!existing) return { error: "Account not found. Refresh and try again.", success: false };
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          name,
          email,
          ...(formData.has("country") ? location : {}),
          ...(existing.role === "TEACHER" ? { teacherProfile: { upsert: { create: {}, update: {} } } } : {}),
        },
      });
      // Timetable currently stores the assigned teacher's display name as text.
      // Keep those existing timetable rows in sync when a teacher is renamed.
      if (existing.role === "TEACHER" && existing.name !== name) {
        const sameNameTeachers = await tx.user.count({ where: { role: "TEACHER", name: existing.name } });
        if (sameNameTeachers === 1) {
          await tx.timetable.updateMany({ where: { teacher: existing.name }, data: { teacher: name } });
        }
      }
      await tx.auditLog.create({ data: { userId: admin.id, action: "EDIT_USER_ACCOUNT", details: `Updated account details for ${existing.role}: ${existing.name} (${existing.email}) → ${name} (${email})` } });
    });
    revalidatePath("/admin/users");
    if (existing.role === "TEACHER") revalidatePath("/admin/teachers");
    if (existing.role === "PARENT") revalidatePath("/admin/parents");
    return { error: null, success: true };
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return { error: "That email address is already used by another account.", success: false };
    return { error: "Account details could not be updated. No linked school records were changed.", success: false };
  }
}

export async function changeUserStatusAction(formData: FormData): Promise<UserActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const nextStatus = String(formData.get("nextStatus") || "");
  const adminPassword = String(formData.get("adminPassword") || "");
  if (!userId || !["ACTIVE", "DISABLED"].includes(nextStatus)) return { error: "Invalid account status request.", success: false };
  if (userId === admin.id) return { error: "You cannot deactivate the administrator account currently in use.", success: false };
  if (!(await verifyAdminPassword(admin.id, adminPassword))) return { error: "Administrator password is incorrect.", success: false };

  try {
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, status: true } });
    if (!target) return { error: "Account not found. Refresh and try again.", success: false };
    await prisma.$transaction(async (tx) => {
      if (target.role === "ADMIN" && nextStatus === "DISABLED") {
        const activeAdmins = await tx.user.count({ where: { role: "ADMIN", status: "ACTIVE" } });
        if (activeAdmins <= 1) throw new Error("LAST_ACTIVE_ADMIN");
      }
      await tx.user.update({ where: { id: userId }, data: { status: nextStatus } });
      if (nextStatus === "DISABLED") {
        await tx.session.deleteMany({ where: { userId } });
        await tx.passwordResetToken.deleteMany({ where: { userId } });
      }
      await tx.auditLog.create({ data: { userId: admin.id, action: nextStatus === "DISABLED" ? "DEACTIVATE_USER" : "REACTIVATE_USER", details: `${nextStatus === "DISABLED" ? "Deactivated" : "Reactivated"} ${target.role} account: ${target.name} (${target.email}). Linked records preserved.` } });
    }, { isolationLevel: "Serializable" });
    revalidatePath("/admin/users");
    if (target.role === "TEACHER") revalidatePath("/admin/teachers");
    if (target.role === "PARENT") revalidatePath("/admin/parents");
    return { error: null, success: true };
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ACTIVE_ADMIN") return { error: "The last active administrator cannot be deactivated. Create another administrator first.", success: false };
    return { error: "Account status could not be changed. Linked school records have been preserved.", success: false };
  }
}

export async function createStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "");
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));

  if (!name || !email || !password || !role) return { error: "All fields are required.", success: false };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", success: false };
  if (!["ADMIN", "TEACHER", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"].includes(role)) return { error: "Choose a valid staff role.", success: false };
  if (password.length < 8) return { error: "Password must be at least 8 characters.", success: false };

  try {
    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: {
        name, email, passwordHash, role: role as any, status: "ACTIVE", ...location,
        ...(role === "TEACHER" ? { teacherProfile: { create: {} } } : {}),
      },
    });
    await logAction(admin.id, "CREATE_STAFF", `Created ${role} account for ${name} (${email})`);
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return { error: "This email is already in use.", success: false };
    return { error: "Could not create user account. Please try again.", success: false };
  }
  revalidatePath("/admin/users");
  revalidatePath("/admin/teachers");
  return { error: null, success: true };
}


const SUB_ADMIN_PERMISSION_KEYS = [
  "moderate_messages",
  "moderate_attachments",
  "manage_groups",
  "publish_announcements",
  "communicate_teachers",
  "communicate_parents",
  "communicate_bursar",
  "communicate_other_staff",
] as const;

/** Admin-only permission assignment. Removing every checkbox revokes all optional powers. */
export async function updateSubAdminPermissionsAction(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const requested = [...new Set(formData.getAll("permissions").map((value) => String(value)))];
  const permissions = requested.filter((value): value is typeof SUB_ADMIN_PERMISSION_KEYS[number] =>
    SUB_ADMIN_PERMISSION_KEYS.includes(value as typeof SUB_ADMIN_PERMISSION_KEYS[number])
  );
  if (!userId || userId === admin.id) return;
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, role: true },
  });
  if (!target || target.role !== "SUB_ADMIN") return;

  await prisma.$transaction(async (tx) => {
    await tx.subAdminPermission.deleteMany({ where: { userId } });
    if (permissions.length) {
      await tx.subAdminPermission.createMany({
        data: permissions.map((permission) => ({ userId, permission, grantedById: admin.id })),
      });
    }
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "SUB_ADMIN_PERMISSIONS_UPDATED",
        details: JSON.stringify({ targetUserId: userId, targetName: target.name, permissions }),
      },
    });
  });
  revalidatePath("/admin/users");
  revalidatePath("/messages");
}
