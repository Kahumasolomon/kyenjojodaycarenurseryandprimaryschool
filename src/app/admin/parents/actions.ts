"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";

export type ParentState = { error: string | null; success: boolean };

export async function createParentAction(_prev: ParentState, formData: FormData): Promise<ParentState> {
  const admin = await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));
  const learnerIds = [...new Set(formData.getAll("learnerIds").map((value) => String(value).trim()).filter(Boolean))];

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required.", success: false };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address.", success: false };
  }
  if (password.length < 8) {
    return { error: "Use a password with at least 8 characters.", success: false };
  }
  if (learnerIds.length === 0) {
    return { error: "Select at least one learner to link to this parent account.", success: false };
  }

  try {
    const [existingUser, matchingLearners] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.learnerProfile.findMany({ where: { id: { in: learnerIds } }, select: { id: true } }),
    ]);

    if (existingUser) {
      return { error: "A user with this email already exists.", success: false };
    }
    if (matchingLearners.length !== learnerIds.length) {
      return { error: "One or more selected learners could not be found. Refresh the page and try again.", success: false };
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction(async (tx) => {
      const matchingAccount = phone ? await tx.guardianProfile.findFirst({
        where: {
          phone,
          user: { is: { role: "PARENT", name: { equals: name, mode: "insensitive" } } },
        },
        select: { id: true },
      }) : null;
      if (matchingAccount) throw new Error("PARENT_ACCOUNT_EXISTS");

      const existingAdmissionProfile = phone ? await tx.guardianProfile.findFirst({
        where: {
          phone,
          userId: null,
          learners: { some: { learnerId: { in: learnerIds } } },
        },
        select: { id: true },
      }) : null;

      if (existingAdmissionProfile) {
        await tx.guardianProfile.update({
          where: { id: existingAdmissionProfile.id },
          data: {
            relationship: relationship || null,
            user: { create: { name, email, passwordHash, role: "PARENT", status: "ACTIVE", ...location } },
          },
        });
        await tx.learnerGuardian.createMany({
          data: learnerIds.map((learnerId) => ({ learnerId, guardianId: existingAdmissionProfile.id })),
          skipDuplicates: true,
        });
      } else {
        await tx.user.create({
          data: {
            name,
            email,
            passwordHash,
            role: "PARENT",
            status: "ACTIVE",
            ...location,
            guardianProfile: {
              create: {
                phone: phone || null,
                relationship: relationship || null,
                learners: {
                  create: learnerIds.map((learnerId) => ({ learner: { connect: { id: learnerId } } })),
                },
              },
            },
          },
        });
      }
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "PARENT_ACCOUNT_EXISTS") {
      return { error: "This parent already has an account linked to the registered contact. Open the existing account instead of creating a duplicate.", success: false };
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return { error: "A user with this email already exists.", success: false };
    }
    return { error: "Could not create the parent account. Please check the details and try again.", success: false };
  }

  await logAction(admin.id, "CREATE_PARENT_ACCOUNT", `Created parent account ${name}; linked learners: ${learnerIds.length}`);
  revalidatePath("/admin/parents");
  return { error: null, success: true };
}
