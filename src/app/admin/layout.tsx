import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import NotificationBell from "@/components/NotificationBell";
import AdminSidebar from "@/components/AdminSidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  // If no user is logged in (e.g. they are on the login page), just show the page
  if (!user) {
    return <div className="min-h-screen bg-gray-50">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 w-full">
        
        {/* Top Navbar (Desktop only) */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-30">
          <h1 className="text-lg font-semibold text-gray-800">School Management System</h1>
          
          <div className="flex items-center gap-6">
            <NotificationBell />
            
            <div className="flex items-center gap-3 border-l border-gray-200 pl-6">
              <div className="text-right">
                <div className="text-sm font-bold text-gray-800">{user.name}</div>
                <div className="text-xs text-gray-500">{user.role}</div>
              </div>
              <form action="/admin/logout" method="post">
                <button type="submit" className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100 transition">
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* Mobile Top Bar (Shows just Logout & Bell next to the Sidebar Toggle) */}
        <div className="lg:hidden flex items-center justify-end px-4 py-2 bg-white border-b gap-4">
          <NotificationBell />
          <form action="/admin/logout" method="post">
             <button type="submit" className="text-xs font-bold text-red-600">Logout</button>
          </form>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}