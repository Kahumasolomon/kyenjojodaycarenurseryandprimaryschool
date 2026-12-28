"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

const RETAIN_ACTION_KEYWORDS = [
  "SECURITY", "AUTH", "LOGIN", "PASSWORD", "ACCOUNT", "USER", "ROLE", "PERMISSION",
  "PAYMENT", "FEE", "FINANCE", "DELETE", "LEARNER", "MARK", "ATTENDANCE", "PROGRESSION",
  "PROMOTION", "REPEAT", "GATE", "COLLECTOR", "SESSION", "ACCESS",
];

export type AuditCleanupResult = { ok: boolean; message: string; clearedCount?: number };

export async function clearEligibleOldAuditLogsAction(formData: FormData): Promise<AuditCleanupResult> {
  try {
    const admin = await requireAdmin();
    if (String(formData.get("confirmation") || "") !== "CLEAR_OLD_AUDIT_LOGS") {
      return { ok: false, message: "Confirmation did not match. No records were changed." };
    }

    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 2);
    const where = {
      createdAt: { lt: cutoff },
      NOT: RETAIN_ACTION_KEYWORDS.map((keyword) => ({
        action: { contains: keyword, mode: "insensitive" as const },
      })),
    };

    const clearedCount = await prisma.$transaction(async (tx) => {
      const eligibleCount = await tx.auditLog.count({ where });
      if (eligibleCount === 0) return 0;
      await tx.auditLog.deleteMany({ where });
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: "AUDIT_LOG_RETENTION_CLEANUP",
          details: `Admin cleared ${eligibleCount} eligible audit entries older than two years. Security, account, permission, finance, learner, marks, attendance, gate and progression records were excluded.`,
        },
      });
      return eligibleCount;
    });

    revalidatePath("/admin/audit");
    return {
      ok: true,
      clearedCount,
      message: clearedCount
        ? `Cleanup complete. ${clearedCount} eligible old audit ${clearedCount === 1 ? "entry was" : "entries were"} cleared. Protected records were retained.`
        : "Nothing needed clearing. No eligible old audit entries were found.",
    };
  } catch {
    return { ok: false, message: "The cleanup could not be completed. No success was reported; please try again or contact support." };
  }
}
