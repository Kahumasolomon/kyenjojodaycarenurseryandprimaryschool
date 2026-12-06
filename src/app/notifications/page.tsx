import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  // Mark all as read when they visit the page
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-serif text-2xl font-bold text-primary">Notifications</h1>
        <Link href={user.role === "ADMIN" ? "/admin" : `/${user.role.toLowerCase()}`} className="text-sm font-semibold text-primary underline">
          Back to Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {notifications.length === 0 ? (
          <p className="p-6 text-center text-gray-500">You have no notifications yet.</p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {notifications.map(n => (
              <li key={n.id} className={`p-4 ${!n.isRead ? 'bg-blue-50' : ''}`}>
                <div className="flex justify-between items-start mb-1">
                  <h3 className={`font-semibold ${!n.isRead ? 'text-primary' : 'text-gray-800'}`}>{n.title}</h3>
                  <span className="text-xs text-gray-500">{n.createdAt.toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-700">{n.message}</p>
                {n.link && (
                  <Link href={n.link} className="text-xs text-blue-600 font-semibold underline mt-2 inline-block">
                    View Details &rarr;
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}