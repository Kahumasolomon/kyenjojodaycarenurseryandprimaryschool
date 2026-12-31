import { createHmac } from "crypto";
import { prisma } from "@/lib/db";

function digest(value: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be >= 32 characters");
  return createHmac("sha256", secret).update(value).digest("hex");
}

function bucketKeys(identifier: string, ip: string | null) {
  const normalized = identifier.trim().toLowerCase();
  const keys = [`identifier:${digest(normalized)}`];
  if (ip) keys.push(`ip:${digest(ip)}`);
  return keys;
}

export async function checkMobileLoginAllowed(identifier: string, ip: string | null) {
  const keys = bucketKeys(identifier, ip);
  const buckets = await prisma.authRateLimit.findMany({
    where: { key: { in: keys }, blockedUntil: { gt: new Date() } },
    select: { blockedUntil: true },
  });
  const blockedUntil = buckets
    .map((bucket) => bucket.blockedUntil)
    .filter((value): value is Date => value !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;

  return {
    allowed: blockedUntil === null,
    retryAfterSeconds: blockedUntil
      ? Math.max(1, Math.ceil((blockedUntil.getTime() - Date.now()) / 1000))
      : 0,
  };
}

async function recordFailureInBucket(key: string): Promise<Date | null> {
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

export async function recordMobileLoginFailure(identifier: string, ip: string | null) {
  const results = await Promise.all(bucketKeys(identifier, ip).map(recordFailureInBucket));
  const blockedUntil = results
    .filter((value): value is Date => value !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;

  return {
    blocked: blockedUntil !== null,
    retryAfterSeconds: blockedUntil
      ? Math.max(1, Math.ceil((blockedUntil.getTime() - Date.now()) / 1000))
      : 0,
  };
}

export async function clearMobileLoginIdentifierAttempts(identifier: string) {
  const key = bucketKeys(identifier, null)[0];
  await prisma.authRateLimit.deleteMany({ where: { key } });
}
