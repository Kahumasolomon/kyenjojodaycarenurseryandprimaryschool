import ForgotPasswordForm from "./ForgotPasswordForm";
import { school } from "@/lib/content";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-md px-3 py-10 sm:px-4 sm:py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Recover your parent password</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{school.motto}</p>
      <p className="mt-2 text-sm leading-6 text-gray-600">Verify the learner and registered parent details, then answer the two security questions you set during parent registration. If you registered before recovery questions were introduced, sign in and set them under Profile Settings. If you cannot sign in or no longer have access to your registered phone details, contact the school office for Admin identity verification.</p>
      <ForgotPasswordForm />
      <p className="mt-5 text-center text-sm"><a href="/login" className="text-primary underline">Back to login</a></p>
    </main>
  );
}
