import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";
import NotificationBellClient from "@/components/NotificationBellClient";

export const dynamic = "force-dynamic";

export default async function NotificationBell() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [unreadCount, recent] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, message: true, link: true, isRead: true, createdAt: true },
    }),
  ]);

  return (
    <>
      <RefreshWhileVisible intervalMs={15000} />
      <NotificationBellClient unreadCount={unreadCount} recent={recent} />
    </>
  );
}
