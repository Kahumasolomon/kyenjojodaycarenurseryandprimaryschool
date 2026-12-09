import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import BursarClient from "./BursarClient";

export const dynamic = "force-dynamic";

export default async function BursarDashboard({
  searchParams,
}: {
  searchParams: { year?: string; tab?: string; q?: string; class?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const yearFilter = searchParams.year || "";
  const tab = searchParams.tab || "defaulters"; // Default to debtors to chase money
  const query = searchParams.q || "";
  const classFilter = searchParams.class || "";

  // 1. Fetch Academic Years for dropdown
  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });

  // 2. Fetch Learners with filters
  const where: any = {};
  if (query) {
    where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { admissionNo: { contains: query, mode: "insensitive" } },
    ];
  }
  if (classFilter) where.classLevel = classFilter;

  const learners = await prisma.learnerProfile.findMany({
    where,
    include: {
      invoices: {
        where: yearFilter ? { academicYear: { name: yearFilter } } : {},
        include: { payments: true }
      },
      guardians: { include: { guardian: true } },
      enrollments: { where: yearFilter ? { academicYear: { name: yearFilter } } : {} },
    },
    orderBy: { firstName: "asc" },
  });

  // 3. Process Data for UI
  const processedLearners = learners.map(l => {
    const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
    const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
    const balance = billed - paid;
    
    // If we are looking at a historical year, use the class they were in that year
    const historicalClass = yearFilter && l.enrollments.length > 0 ? l.enrollments[0].classLevel : l.classLevel;

    return {
      id: l.id,
      admissionNo: l.admissionNo,
      name: `${l.firstName} ${l.lastName}`,
      classLevel: historicalClass,
      billed,
      paid,
      balance,
      parentPhone: l.guardians[0]?.guardian.phone || "No Phone",
      status: balance <= 0 && billed > 0 ? "PAID" : (billed === 0 ? "UNBILLED" : "OWING")
    };
  });

  // 4. Calculate Stats (only based on current filter)
  const totalBilled = processedLearners.reduce((s, l) => s + l.billed, 0);
  const totalPaid = processedLearners.reduce((s, l) => s + l.paid, 0);
  const totalBalance = processedLearners.reduce((s, l) => s + (l.balance > 0 ? l.balance : 0), 0);
  const defaultersCount = processedLearners.filter(l => l.balance > 0).length;

  return (
    <BursarClient 
      user={user}
      learners={processedLearners}
      years={years}
      currentYear={yearFilter}
      stats={{ totalBilled, totalPaid, totalBalance, defaultersCount }}
      currentTab={tab}
      searchParams={searchParams}
    />
  );
}