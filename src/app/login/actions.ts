"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { createSession } from "@/lib/session";

export type LoginState = { error: string | null };

export async function genericLoginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const identifier = String(formData.get("identifier") || formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!identifier || !password) return { error: "Enter your email address or, for a parent account, a linked learner's admission number, together with your password." };

  let user;
  try {
    if (identifier.includes("@")) {
      user = await prisma.user.findUnique({ where: { email: identifier.toLowerCase() } });
    } else {
      // Admission numbers are parent login aliases only. A learner must already
      // be linked to an existing parent account; this never creates or links
      // accounts during login.
      const learner = await prisma.learnerProfile.findUnique({
        where: { admissionNo: identifier.toUpperCase() },
        select: {
          guardians: {
            select: {
              guardian: {
                select: {
                  user: { select: { id: true, email: true, name: true, role: true, status: true, passwordHash: true } },
                },
              },
            },
          },
        },
      });
      const linkedParentUsers = learner?.guardians
        .map((link) => link.guardian.user)
        .filter((candidate) => candidate?.role === "PARENT") ?? [];
      const uniqueParentUsers = Array.from(new Map(linkedParentUsers.filter((candidate) => candidate !== null).map((candidate) => [candidate!.id, candidate!])).values());
      // If two different parent accounts are linked to the same learner, the
      // admission number is ambiguous. Ask the parent to use their email.
      if (uniqueParentUsers.length === 1) user = uniqueParentUsers[0];
    }
  } catch {
    return { error: "We could not sign you in right now. Please try again shortly." };
  }

  if (!user) return { error: "Invalid login details, or the account is inactive. Please contact the school office." };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || user.status !== "ACTIVE") {
    return { error: "Invalid login details, or the account is inactive. Please contact the school office." };
  }

  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ua = h.get("user-agent") ?? null;

  await createSession(user.id, ip, ua);

  // Roles with existing Messages access enter the shared communication workspace first.
  // Learner access is kept unchanged until its communication permissions are defined.
  const mobileFirst = formData.get("mobileFirst") === "1";
  if (mobileFirst && user.role !== "GATEKEEPER" && user.role !== "LEARNER") redirect("/messages");

  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "BURSAR") redirect("/bursar");
  if (user.role === "GATEKEEPER") redirect("/gatekeeper");
  if (user.role === "TEACHER") redirect("/teacher");
  if (user.role === "PARENT") redirect("/parent");
  if (user.role === "LEARNER") redirect("/learner");
  if (user.role === "OTHER_STAFF" || user.role === "SUB_ADMIN") redirect("/messages");

  redirect("/");
}
