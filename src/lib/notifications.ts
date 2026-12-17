import { prisma } from "./db";

export async function sendNotification(userId: string, title: string, message: string, link?: string) {
  try {
    await prisma.notification.create({ data: { userId, title, message, link } });
  } catch (error) {
    console.error("Failed to send notification", error);
  }
}

export async function sendNotificationToAdmins(title: string, message: string, link = "/admin/attendance-reports") {
  try {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
    await Promise.all(admins.map((admin) => sendNotification(admin.id, title, message, link)));
  } catch (error) {
    console.error("Failed to notify administrators", error);
  }
}

export async function sendDailyClassSummaryToAdmins(title: string, message: string, link = "/admin/attendance-reports") {
  try {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const dayStart = new Date(date + "T00:00:00.000Z");
    await Promise.all(admins.map(async (admin) => {
      const existing = await prisma.notification.findFirst({
        where: { userId: admin.id, title, createdAt: { gte: dayStart } },
        select: { id: true },
      });
      if (existing) {
        await prisma.notification.update({ where: { id: existing.id }, data: { message, link, isRead: false } });
      } else {
        await sendNotification(admin.id, title, message, link);
      }
    }));
  } catch (error) {
    console.error("Failed to send daily class summary", error);
  }
}

export async function sendNotificationToGuardians(learnerId: string, title: string, message: string, link = `/parent#learner-${learnerId}`) {
  try {
    const guardians = await prisma.learnerGuardian.findMany({
      where: { learnerId },
      include: { guardian: { include: { user: true } } }
    });
    await Promise.all(guardians.flatMap((g) => g.guardian.user ? [sendNotification(g.guardian.user.id, title, message, link)] : []));
  } catch (error) {
    console.error("Failed to send notification to guardians", error);
  }
}