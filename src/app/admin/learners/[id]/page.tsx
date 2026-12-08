import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import LearnerProfileClient from "@/components/admin/LearnerProfileClient";

export const dynamic = "force-dynamic";

export default async function LearnerProfilePage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) {
    redirect("/login");
  }

  try {
    const learner = await prisma.learnerProfile.findUnique({
      where: { id: params.id },
      include: {
        marks: { include: { subject: true, exam: true } },
        attendances: { orderBy: { date: "desc" }, take: 30 },
        gateLogs: { orderBy: { timestamp: "desc" }, take: 10 },
        invoices: { include: { payments: true } },
        guardians: { include: { guardian: { include: { user: true } } } },
        disciplines: { orderBy: { date: "desc" } },
      },
    });

    if (!learner) notFound();

    return (
      <LearnerProfileClient 
        learner={learner} 
        userRole={user.role} 
      />
    );
  } catch (error: any) {
    // This will show the exact database error on the screen if it fails
    return (
      <div className="p-8 max-w-2xl mx-auto bg-white border border-red-200 rounded-lg m-6 shadow-sm">
        <h2 className="text-xl font-bold text-red-600 mb-2">Profile Error Caught</h2>
        <p className="text-sm text-gray-700 mb-4">The server crashed while loading this profile. Here is the exact reason:</p>
        <pre className="bg-red-50 text-red-800 p-4 rounded text-xs overflow-auto whitespace-pre-wrap border border-red-100">
          {error.message}
        </pre>
        <p className="mt-4 text-sm text-gray-600">
          <strong>What to do:</strong> If it mentions "DisciplineLog", you need to run <code className="bg-gray-100 px-1">pnpm prisma db push</code> to sync your database.
        </p>
      </div>
    );
  }
}