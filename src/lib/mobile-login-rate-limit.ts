import { createHmac } from "crypto";
import { prisma } from "@/lib/db";

const WINDOW_MINUTES = 15;
const MAX_ATTEMPTS = 8;

function digest(value: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be >= 32 characters");
  return createHmac("sha256", secret).update(value).digest("hex");
}

async function consumeBucket(key: string): Promise<Date | null> {
  const rows = await prisma.$queryRaw<Array<{ attempts: number; blockedUntil: Date | null }>>`
    INSERT INTO "AuthRateLimit" ("key", "attempts", "windowStartedAt", "blockedUntil", "createdAt", "updatedAt")
    VALUES (${key}, 1, NOW(), NULL, NOW(), NOW())
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE
        WHEN "AuthRateLimit"."blockedUntil" > NOW() THEN "AuthRateLimit"."attempts"
        WHEN "AuthRateLimit"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN 1
        ELSE "AuthRateLimit"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "AuthRateLimit"."blockedUntil" > NOW() THEN "AuthRateLimit"."windowStartedAt"
        WHEN "AuthRateLimit"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN NOW()
        ELSE "AuthRateLimit"."windowStartedAt"
      END,
      "blockedUntil" = CASE
        WHEN "AuthRateLimit"."blockedUntil" > NOW() THEN "AuthRateLimit"."blockedUntil"
        WHEN "AuthRateLimit"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN NULL
        WHEN "AuthRateLimit"."attempts" + 1 >= 8 THEN NOW() + INTERVAL '15 minutes'
        ELSE "AuthRateLimit"."blockedUntil"
      END,
      "updatedAt" = NOW()
    RETURNING "attempts", "blockedUntil"
  `;
  const row = rows[0];
  return row && row.blockedUntil && row.blockedUntil.getTime() > Date.now() ? row.blockedUntil : null;
}

export async function consumeMobileLoginAttempt(identifier: string, ip: string | null) {
  const normalized = identifier.trim().toLowerCase();
  const keys = [`identifier:${digest(normalized)}`];
  if (ip) keys.push(`ip:${digest(ip)}`);

  const results = await Promise.all(keys.map(consumeBucket));
  const blockedUntil = results
    .filter((value): value is Date => value !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;

  return {
    allowed: blockedUntil === null,
    retryAfterSeconds: blockedUntil
      ? Math.max(1, Math.ceil((blockedUntil.getTime() - Date.now()) / 1000))
      : 0,
  };
}

export async function clearMobileLoginAttempts(identifier: string, ip: string | null) {
  const normalized = identifier.trim().toLowerCase();
  const keys = [`identifier:${digest(normalized)}`];
  if (ip) keys.push(`ip:${digest(ip)}`);
  await prisma.authRateLimit.deleteMany({ where: { key: { in: keys } } });
}
