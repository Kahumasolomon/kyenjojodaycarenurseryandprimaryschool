import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { markAllNotificationsReadAction, markNotificationReadAction, openNotificationAction } from "./actions";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";
import { formatUgandaDateTime } from "@/lib/date-time";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "OTHER_STAFF") redirect("/messages");

  // Remove attendance updates as soon as this user next opens notifications after their 24-hour lifetime.
  await prisma.notification.deleteMany({
    where: {
      userId: user.id,
      createdAt: { lte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      title: { contains: "attendance", mode: "insensitive" },
    },
  });

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const dashboardPath = user.role === "ADMIN" ? "/admin" : user.role === "LEARNER" ? "/login" : `/${user.role.toLowerCase()}`;

  return (
    <main className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-6 sm:py-8">
      <RefreshWhileVisible intervalMs={15000} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Your updates</p>
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">{unreadCount} unread notifications</p>
        </div>
        <Link href={dashboardPath} className="inline-flex min-h-10 items-center text-sm font-semibold text-indigo-700 hover:underline">Back to dashboard</Link>
      </div>

      {unreadCount > 0 && (
        <form action={markAllNotificationsReadAction} className="mb-4 flex justify-end">
          <button className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">Mark all as read</button>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {notifications.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="font-semibold text-slate-800">You are all caught up</p>
            <p className="mt-1 text-sm text-slate-500">New school updates will appear here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <li key={item.id} className={item.isRead ? "px-4 py-4 sm:px-5" : "bg-indigo-50/60 px-4 py-4 sm:px-5"}>
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.isRead ? "bg-slate-200" : "bg-indigo-600"}`} />
                  <div className="min-w-0 flex-1">
                    {item.link ? (
                      <form action={openNotificationAction}>
                        <input type="hidden" name="notificationId" value={item.id} />
                        <button type="submit" className="block w-full cursor-pointer text-left">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                            <time className="text-[11px] text-slate-400">{formatUgandaDateTime(item.createdAt)}</time>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{item.message}</p>
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                          <time className="text-[11px] text-slate-400">{item.createdAt.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{item.message}</p>
                      </>
                    )}
                    {!item.isRead && (
                      <form action={markNotificationReadAction} className="mt-3">
                        <input type="hidden" name="notificationId" value={item.id} />
                        <button className="text-xs font-semibold text-slate-500 hover:text-indigo-700">Mark as read</button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
