"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { createSession } from "@/lib/session";

export type LoginState = { error: string | null };

export async function genericLoginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) return { error: "Email and password are required." };

  let user;
  try {
    user = await prisma.user.findUnique({ where: { email } });
  } catch {
    return { error: "We could not sign you in right now. Please try again shortly." };
  }

  if (!user) return { error: "Invalid email or password." };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || user.status !== "ACTIVE") {
    return { error: "Invalid email or password, or the account is inactive. Please contact the school office." };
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
