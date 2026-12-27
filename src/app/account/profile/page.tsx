import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import ProfilePhotoManager from "./ProfilePhotoManager";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "LEARNER") redirect("/login");

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-3 py-6 sm:px-5 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">My account</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Profile settings</h1>
        <p className="mt-1 text-sm text-slate-600">Manage the photo shown with your school messages.</p>
      </header>
      <ProfilePhotoManager userId={user.id} name={user.name} currentPhotoUrl={user.photoUrl} />
    </main>
  );
}
