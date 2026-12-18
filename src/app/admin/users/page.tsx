import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { resetPasswordAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  await requireAdmin();
  
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">User Management</h1>
          <p className="text-sm text-gray-600">Manage all system accounts, roles, and reset passwords.</p>
        </div>
        <Link 
          href="/admin/users/new" 
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm"
        >
          + Create User
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Reset Password</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50 transition">
                <td className="px-4 py-3 font-semibold text-xs">
                  <span className={`px-2 py-1 rounded-md ${
                    u.role === 'ADMIN' ? 'bg-primary text-white' : 
                    u.role === 'BURSAR' ? 'bg-orange-100 text-orange-800' :
                    u.role === 'GATEKEEPER' ? 'bg-purple-100 text-purple-800' :
                    u.role === 'TEACHER' ? 'bg-blue-100 text-blue-800' : 
                    u.role === 'PARENT' ? 'bg-green-100 text-green-800' : 
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-800">{u.name}</td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3">
                  <form action={resetPasswordAction} className="flex gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <input name="newPassword" type="text" placeholder="New Password" required minLength={6} className="w-32 rounded border px-2 py-1.5 text-xs" />
                    <button type="submit" className="bg-gray-800 text-white text-xs px-3 py-1.5 rounded hover:bg-gray-700 transition">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}