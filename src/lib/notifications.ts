import { prisma } from "./db";

export async function sendNotification(userId: string, title: string, message: string, link?: string) {
  try {
    await prisma.notification.create({
      data: { userId, title, message, link },
    });
  } catch (error) {
    console.error("Failed to send notification", error);
  }
}

export async function sendNotificationToGuardians(learnerId: string, title: string, message: string, link = `/parent#learner-${learnerId}`) {
  try {
    const guardians = await prisma.learnerGuardian.findMany({
      where: { learnerId },
      include: { guardian: { include: { user: true } } }
    });

    for (const g of guardians) {
      if (g.guardian.user) {
        await sendNotification(g.guardian.user.id, title, message, link);
      }
    }
  } catch (error) {
    console.error("Failed to send notification to guardians", error);
  }
}