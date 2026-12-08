import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import LearnerProfileClient from "@/components/admin/LearnerProfileClient";

export const dynamic = "force-dynamic";

export default async function LearnerProfilePage({ params }: { params: { id: string } }) {
  // 1. Verify the user is logged in and is an Admin or Teacher
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) {
    redirect("/login");
  }

  // 2. Fetch ALL the learner's data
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

  // 3. If no learner is found with that ID, show 404
  if (!learner) notFound();

  // 4. Render the interactive profile client
  return (
    <LearnerProfileClient 
      learner={learner} 
      userRole={user.role} 
    />
  );
}