import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export default async function ParentDashboard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  // Fetch the guardian profile and all linked learners
  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: user.id },
    include: {
      learners: {
        include: {
          learner: true,
        },
      },
    },
  });

  if (!guardian) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold text-primary">Parent Portal</h1>
        <p className="mt-4 text-red-600">No guardian profile found. Please contact the school administration.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
      <p className="text-sm text-gray-600">This is the Parent Portal. You can view your linked children below.</p>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-primary mb-4">My Children</h2>
        {guardian.learners.length === 0 ? (
          <p className="text-sm text-gray-500">No learners have been linked to your account yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {guardian.learners.map((link) => (
              <div key={link.learnerId} className="rounded-lg border border-primary/20 bg-white p-4 shadow-sm">
                <h3 className="font-semibold text-primary">{link.learner.firstName} {link.learner.lastName}</h3>
                <p className="text-xs text-gray-600">Adm No: {link.learner.admissionNo}</p>
                <p className="text-xs text-gray-600">Class: {link.learner.classLevel} {link.learner.stream}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}