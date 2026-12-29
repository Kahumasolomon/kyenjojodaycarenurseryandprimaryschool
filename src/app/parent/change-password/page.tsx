import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import ParentChangePasswordForm from "./ParentChangePasswordForm";

export const dynamic = "force-dynamic";

export default async function ParentChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  return (
    <main className="mx-auto w-full max-w-lg px-3 py-5 sm:px-4 sm:py-8">
      <Link href="/parent" className="text-sm font-medium text-primary hover:underline">← Back to Parent Portal</Link>
      <h1 className="mb-2 mt-4 break-words text-2xl font-bold text-primary">Change Password</h1>
      <p className="mb-6 text-sm leading-relaxed text-gray-600">Enter your current password, then choose a new password with at least 8 characters.</p>
      <ParentChangePasswordForm />
      <p className="mt-4 text-xs text-gray-500">For your security, changing your password signs this account out of all devices.</p>
    </main>
  );
}
