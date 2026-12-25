import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { changeParentPasswordAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ParentChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  return (
    <main className="mx-auto w-full max-w-lg px-3 py-5 sm:px-4 sm:py-8">
      <Link href="/parent" className="text-sm font-medium text-primary hover:underline">← Back to Parent Portal</Link>
      <h1 className="mb-2 mt-4 break-words text-2xl font-bold text-primary">Change Password</h1>
      <p className="mb-6 text-sm leading-relaxed text-gray-600">Enter your current password, then choose a new password with at least 8 characters.</p>
      <form action={changeParentPasswordAction} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <label className="block text-sm font-medium">Current password
          <input name="currentPassword" type="password" autoComplete="current-password" required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">New password
          <input name="newPassword" type="password" autoComplete="new-password" minLength={8} required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">Confirm new password
          <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
        <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Update Password</button>
      </form>
      <p className="mt-4 text-xs text-gray-500">For your security, changing your password signs this account out of all devices.</p>
    </main>
  );
}
