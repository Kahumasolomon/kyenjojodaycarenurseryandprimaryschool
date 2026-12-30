import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import NotificationBell from "@/components/NotificationBell";
import { getPublicSettings } from "@/lib/settings";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/messages");
  const settings = await getPublicSettings();

  return <AdminShell user={user} bell={<NotificationBell />} settings={settings}>{children}</AdminShell>;
}
