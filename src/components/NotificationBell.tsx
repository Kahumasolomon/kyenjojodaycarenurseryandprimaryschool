import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { markNotificationReadAction, openNotificationAction } from "@/app/notifications/actions";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";
import NotificationDismissOnOpen from "@/components/NotificationDismissOnOpen";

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
    <details className="relative">
      <NotificationDismissOnOpen />
      <summary
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 [&::-webkit-details-marker]:hidden"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            <p className="text-xs text-slate-500">{unreadCount} unread</p>
          </div>
          <Link href="/notifications" className="text-xs font-semibold text-indigo-700 hover:underline">View all</Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-slate-100">
            {recent.map((item) => (
              <li key={item.id} className={item.isRead ? "px-4 py-3" : "bg-indigo-50/70 px-4 py-3"}>
                <div className="flex items-start gap-2">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-slate-200" : "bg-indigo-600"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 line-clamp-2 break-words text-xs text-slate-600">{item.message}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      {item.link ? <form action={openNotificationAction}><input type="hidden" name="notificationId" value={item.id} /><button className="text-[11px] font-semibold text-indigo-700 hover:underline">Open</button></form> : <span />}
                      <time className="text-[10px] text-slate-400">{item.createdAt.toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
                    </div>
                    {!item.isRead && (
                      <form action={markNotificationReadAction} className="mt-2">
                        <input type="hidden" name="notificationId" value={item.id} />
                        <button className="text-[11px] font-semibold text-slate-500 hover:text-indigo-700">Mark as read</button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="px-4 py-7 text-center text-sm text-slate-500">You are all caught up.</p>}
      </div>
    </details>
    </>
  );
}
