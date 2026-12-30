"use server";

import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";
import { redirect } from "next/navigation";

export async function updateParentAction(formData: FormData) {
  const admin = await requireAdmin();

  const guardianId = String(formData.get("guardianId") || "");
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));
  const status = String(formData.get("status") || "");
  const temporaryPassword = String(formData.get("temporaryPassword") || "");
  const learnerIds = [...new Set(formData.getAll("learnerIds").map((value) => String(value).trim()).filter(Boolean))];

  if (!guardianId || !name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid name and email address.");
  }
  if (!["PENDING", "ACTIVE", "INACTIVE", "DELETED"].includes(status)) {
    throw new Error("Choose a valid account status.");
  }
  if (temporaryPassword && temporaryPassword.length < 8) {
    throw new Error("A temporary password must be at least 8 characters.");
  }

  const guardian = await prisma.guardianProfile.findUnique({
    where: { id: guardianId },
    select: { id: true, userId: true },
  });
  if (!guardian?.userId) throw new Error("This guardian profile has no login account.");

  const [existingUser, matchingLearners] = await Promise.all([
    prisma.user.findFirst({ where: { email, NOT: { id: guardian.userId } }, select: { id: true } }),
    prisma.learnerProfile.findMany({ where: { id: { in: learnerIds } }, select: { id: true } }),
  ]);
  if (existingUser) throw new Error("That email address is already used by another account.");
  if (matchingLearners.length !== learnerIds.length) throw new Error("One or more selected learners could not be found.");

  const passwordHash = temporaryPassword ? await hashPassword(temporaryPassword) : undefined;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: guardian.userId! },
      data: { name, email, status, ...location, ...(passwordHash ? { passwordHash } : {}) },
    });
    await tx.guardianProfile.update({
      where: { id: guardianId },
      data: { phone: phone || null, relationship: relationship || null },
    });
    await tx.learnerGuardian.deleteMany({ where: { guardianId } });
    if (learnerIds.length) {
      await tx.learnerGuardian.createMany({
        data: learnerIds.map((learnerId) => ({ guardianId, learnerId })),
      });
    }
    if (passwordHash || status !== "ACTIVE") {
      await tx.session.deleteMany({ where: { userId: guardian.userId! } });
    }
  });

  await logAction(admin.id, "UPDATE_PARENT_ACCOUNT", `Updated parent account ${name} (${status}); linked learners: ${learnerIds.length}`);
  revalidatePath("/admin/parents");
  revalidatePath("/parent");
  redirect("/admin/parents");
}
