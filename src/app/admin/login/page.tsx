import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import LoginForm from "./LoginForm";
import Link from "next/link";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user && user.role === "ADMIN") {
    redirect("/admin");
  }

  return (
    <main className="mx-auto w-full max-w-md min-w-0 px-4 py-8 sm:py-16">
      <h1 className="break-words font-serif text-2xl font-bold text-primary">Admin Sign In</h1>
      <p className="mt-1 text-sm text-gray-600">
        Authorised staff only. Login attempts are logged.
      </p>
      <LoginForm />
      
      <div className="mt-8 text-center text-sm border-t border-gray-200 pt-4">
        <p className="text-gray-600">Are you a Teacher or Parent?</p>
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Go to the School Portal Login
        </Link>
      </div>
    </main>
  );
}