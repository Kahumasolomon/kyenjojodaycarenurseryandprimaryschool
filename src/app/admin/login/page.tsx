import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  // If the user is already logged in, send them straight to the dashboard
  const user = await getCurrentUser();
  if (user) {
    redirect("/admin");
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Admin Sign In</h1>
      <p className="mt-1 text-sm text-gray-600">
        Authorised staff only. Login attempts are logged.
      </p>
      <LoginForm />
    </main>
  );
}