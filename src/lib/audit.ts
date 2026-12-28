import { prisma } from "./db";
import { sendNotificationToAdmins } from "./notifications";

export async function logAction(userId: string, action: string, details: string) {
  try {
    const entry = await prisma.auditLog.create({
      data: { userId, action, details },
      select: { id: true },
    });
    try {
      const actor = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
      if (actor && actor.role !== "ADMIN") {
        await sendNotificationToAdmins(
          "Audit activity recorded",
          `${actor.name} (${actor.role}) performed ${action}. Open the audit entry to review the recorded details.`,
          `/admin/audit?highlight=${entry.id}#${entry.id}`,
        );
      }
    } catch (notificationError) {
      console.error("Failed to notify Admin about audit activity", notificationError);
    }
  } catch (error) {
    console.error("Failed to write audit log", error);
  }
}
