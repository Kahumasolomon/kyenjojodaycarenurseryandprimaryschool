import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import NotificationBell from "@/components/NotificationBell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  // If no user is logged in (e.g. they are on the login page), just show the page
  if (!user) {
    return <div className="min-h-screen bg-gray-50">{children}</div>;
  }

  if (user.role !== "ADMIN") redirect("/messages");

  // Pass the Bell component as a prop to the client shell
  return (
    <AdminShell user={user} bell={<NotificationBell />}>
      {children}
    </AdminShell>
  );
}