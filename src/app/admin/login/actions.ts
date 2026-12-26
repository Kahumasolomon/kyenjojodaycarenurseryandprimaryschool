"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { createSession } from "@/lib/session";

export type LoginState = { error: string | null };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) return { error: "Email and password are required." };

  let user;
  try {
    user = await prisma.user.findUnique({ where: { email } });
  } catch (error: any) {
    return { error: `DB Error: ${error.message}` };
  }

  if (!user || user.role !== "ADMIN") {
    return { error: "Invalid admin credentials." };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { error: "Invalid admin credentials." };

  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ua = h.get("user-agent") ?? null;
  
  await createSession(user.id, ip, ua);
  if (formData.get("mobileFirst") === "1") redirect("/messages");
  redirect("/admin");
}