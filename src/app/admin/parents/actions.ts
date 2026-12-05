"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ParentState = { error: string | null; success: boolean };

export async function createParentAction(_prev: ParentState, formData: FormData): Promise<ParentState> {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim();
  const relationship = String(formData.get("relationship") || "").trim();
  
  // Get array of learner IDs selected in the form
  const learnerIds = formData.getAll("learnerIds") as string[];

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required.", success: false };
  }

  try {
    const passwordHash = await hashPassword(password);

    // 1. Create the User (Role: PARENT)
    // 2. Create the GuardianProfile
    // 3. Link to the selected Learners
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "PARENT",
        guardianProfile: {
          create: {
            phone: phone || null,
            relationship: relationship || null,
            learners: {
              create: learnerIds.map((id) => ({
                learnerId: id,
              })),
            },
          },
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return { error: "A user with this email already exists.", success: false };
    }
    return { error: `Could not create parent account: ${error.message}`, success: false };
  }

  revalidatePath("/admin/parents");
  return { error: null, success: true };
}