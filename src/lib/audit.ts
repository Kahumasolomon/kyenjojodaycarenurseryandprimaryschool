import { prisma } from "./db";

export async function logAction(userId: string, action: string, details: string) {
  try {
    await prisma.$transaction(async (tx) => {
      const entry = await tx.auditLog.create({
        data: { userId, action, details },
        select: { id: true },
      });
      const actor = await tx.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
      if (actor && actor.role !== "ADMIN") {
        const admins = await tx.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
        if (admins.length) {
          await tx.notification.createMany({
            data: admins.map(({ id }) => ({
              userId: id,
              title: "Audit activity recorded",
              message: `${actor.name} (${actor.role}) performed ${action}. Open the audit entry to review the recorded details.`,
              link: `/admin/audit?highlight=${entry.id}`,
            })),
          });
        }
      }
    });
  } catch (error) {
    console.error("Failed to write audit log or its Admin notification", error);
  }
}
