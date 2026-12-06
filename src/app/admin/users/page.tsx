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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">User Management</h1>
          <p className="text-sm text-gray-600">Manage all system accounts and reset passwords.</p>
        </div>
      </div>

      <div className="overflow-hidden rounded border border-gray-200 bg-white">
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
              <tr key={u.id}>
                <td className="px-4 py-3 font-semibold text-xs">
                  <span className={`px-2 py-1 rounded ${u.role === 'ADMIN' ? 'bg-primary text-white' : u.role === 'TEACHER' ? 'bg-blue-100 text-blue-800' : u.role === 'PARENT' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-800">{u.name}</td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3">
                  <form action={resetPasswordAction} className="flex gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <input name="newPassword" type="text" placeholder="New Password" required minLength={6} className="w-32 rounded border px-2 py-1 text-xs" />
                    <button type="submit" className="bg-gray-800 text-white text-xs px-3 py-1 rounded">Save</button>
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