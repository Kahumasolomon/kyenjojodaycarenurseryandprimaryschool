import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";
import { cache } from "react"; // <-- Import cache

const COOKIE = "lc_session";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be >= 32 characters");
  return s;
}

function sign(id: string): string {
  const sig = createHmac("sha256", secret()).update(id).digest("hex");
  return `${id}.${sig}`;
}

function unsign(signed: string): string | null {
  const i = signed.lastIndexOf(".");
  if (i < 0) return null;
  const id = signed.slice(0, i);
  const provided = signed.slice(i + 1);
  const expected = createHmac("sha256", secret()).update(id).digest("hex");
  if (provided.length !== expected.length) return null;
  try {
    if (!timingSafeEqual(Buffer.from(provided, "hex"), Buffer.from(expected, "hex"))) return null;
  } catch {
    return null;
  }
  return id;
}

export async function createSession(userId: string, ip: string | null, userAgent: string | null) {
  const expiresAt = new Date(Date.now() + MAX_AGE * 1000);
  const session = await prisma.session.create({
    data: { userId, expiresAt, ip, userAgent },
  });
  cookies().set(COOKIE, sign(session.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return session.id;
}

export async function destroySession() {
  const raw = cookies().get(COOKIE)?.value;
  if (raw) {
    const id = unsign(raw);
    if (id) await prisma.session.deleteMany({ where: { id } });
  }
  cookies().delete(COOKIE);
}

// WE WRAP THIS IN cache() TO PREVENT DUPLICATE DB CALLS
export const getCurrentUser = cache(async () => {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const id = unsign(raw);
  if (!id) return null;
  const session = await prisma.session.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) return null;
  // Stop existing sessions from continuing to access the portal after an account is disabled.
  if (session.user.status !== "ACTIVE") return null;
  return session.user;
});

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");
  return user;
}

export async function requireFinanceAccess() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "BURSAR")) redirect("/login");
  return user;
}

export async function requireGateAccess() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN" || user?.role === "GATEKEEPER") return user;

  if (user?.role === "TEACHER") {
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      select: { isHeadTeacher: true },
    });
    if (profile?.isHeadTeacher) return user;
  }

  redirect("/login");
}
