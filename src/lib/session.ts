import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";
import { cache } from "react";

const COOKIE = "lc_session";
const SESSION_IDLE_MINUTES = 30;
const SESSION_MAX_AGE = SESSION_IDLE_MINUTES * 60;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be >= 32 characters");
  return s;
}

export function signSessionToken(id: string): string {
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

function getRequestSessionToken(): string | null {
  const authorization = headers().get("authorization");
  const bearer = authorization?.match(/^Bearer\\s+(.+)$/i)?.[1];
  return bearer || cookies().get(COOKIE)?.value || null;
}

function setSessionCookie(id: string) {
  cookies().set(COOKIE, signSessionToken(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function createSession(userId: string, ip: string | null, userAgent: string | null) {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);
  const session = await prisma.session.create({
    data: { userId, expiresAt, lastActivityAt: new Date(), ip, userAgent },
  });
  setSessionCookie(session.id);
  return session.id;
}

/**
 * Extends a valid session only when the browser reports real user activity.
 * The database expiry is authoritative; the browser cookie is also renewed
 * for the same 30-minute sliding window.
 */
export async function getSessionTimeRemainingMs(): Promise<number | null> {
  const authorization = headers().get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const raw = bearer || cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const id = unsign(raw);
  if (!id) return null;

  const session = await prisma.session.findUnique({
    where: { id },
    include: { user: { select: { status: true } } },
  });
  if (!session || session.user.status !== "ACTIVE") return null;

  const remaining = Math.min(session.expiresAt.getTime(), session.lastActivityAt.getTime() + SESSION_MAX_AGE * 1000) - Date.now();
  return remaining > 0 ? remaining : null;
}

export async function refreshSessionActivity(): Promise<boolean> {
  const raw = getRequestSessionToken();
  if (!raw) return false;

  const id = unsign(raw);
  if (!id) return false;

  const now = new Date();
  const session = await prisma.session.findUnique({
    where: { id },
    include: { user: { select: { status: true } } },
  });

  if (!session || session.expiresAt <= now || session.lastActivityAt.getTime() + SESSION_MAX_AGE * 1000 <= now.getTime() || session.user.status !== "ACTIVE") {
    return false;
  }

  const nextExpiry = new Date(now.getTime() + SESSION_MAX_AGE * 1000);
  const updated = await prisma.session.updateMany({
    where: { id, expiresAt: { gt: now } },
    data: { expiresAt: nextExpiry, lastActivityAt: now },
  });

  if (updated.count !== 1) return false;
  setSessionCookie(id);
  return true;
}

export async function destroySession() {
  const raw = getRequestSessionToken();
  if (raw) {
    const id = unsign(raw);
    if (id) await prisma.session.deleteMany({ where: { id } });
  }
  cookies().delete(COOKIE);
}

// Request-scoped cache avoids duplicate user lookups during one server render.
export const getCurrentUser = cache(async () => {
  const authorization = headers().get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const raw = bearer || cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const id = unsign(raw);
  if (!id) return null;
  const session = await prisma.session.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!session || session.expiresAt.getTime() <= Date.now() || session.lastActivityAt.getTime() + SESSION_MAX_AGE * 1000 <= Date.now()) return null;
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
