import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import NotificationBell from "@/components/NotificationBell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/messages");

  // Pass the Bell component as a prop to the client shell
  return (
    <AdminShell user={user} bell={<NotificationBell />}>
      {children}
    </AdminShell>
  );
}