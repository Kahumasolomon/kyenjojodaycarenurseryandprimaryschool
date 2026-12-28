"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

const RETAIN_ACTION_KEYWORDS = [
  "SECURITY", "AUTH", "LOGIN", "PASSWORD", "ACCOUNT", "USER", "ROLE", "PERMISSION",
  "PAYMENT", "FEE", "FINANCE", "DELETE", "LEARNER", "MARK", "ATTENDANCE", "PROGRESSION",
  "PROMOTION", "REPEAT", "GATE", "COLLECTOR", "SESSION", "ACCESS",
];

export async function clearEligibleOldAuditLogsAction(formData: FormData) {
  const admin = await requireAdmin();
  if (String(formData.get("confirmation") || "") !== "CLEAR_OLD_AUDIT_LOGS") return;

  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 2);
  const where = {
    createdAt: { lt: cutoff },
    NOT: RETAIN_ACTION_KEYWORDS.map((keyword) => ({
      action: { contains: keyword, mode: "insensitive" as const },
    })),
  };

  await prisma.$transaction(async (tx) => {
    const eligibleCount = await tx.auditLog.count({ where });
    if (eligibleCount === 0) return;
    await tx.auditLog.deleteMany({ where });
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "AUDIT_LOG_RETENTION_CLEANUP",
        details: `Admin cleared ${eligibleCount} eligible audit entries older than two years. Security, account, permission, finance, learner, marks, attendance, gate and progression records were excluded.`,
      },
    });
  });

  revalidatePath("/admin/audit");
}
