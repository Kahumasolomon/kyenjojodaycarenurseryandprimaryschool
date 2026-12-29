import ResetPasswordForm from "./ResetPasswordForm";
import { school } from "@/lib/content";

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Choose a new password</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{school.motto}</p>
      <p className="mt-2 text-sm text-gray-600">Both recovery questions have been verified. Choose a new password with at least 8 characters.</p>
      <ResetPasswordForm token={searchParams.token || ""} />
      <p className="mt-5 text-center text-sm"><a href="/login" className="text-primary underline">Back to login</a></p>
    </main>
  );
}
