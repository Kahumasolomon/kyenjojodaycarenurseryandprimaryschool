import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import BursarClient from "./BursarClient";

export const dynamic = "force-dynamic";

export default async function BursarDashboard({
  searchParams,
}: {
  searchParams: { year?: string; q?: string; class?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const yearFilter = searchParams.year || "";
  const query = searchParams.q || "";
  const classFilter = searchParams.class || "";

  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });

  const where: any = {};
  if (query) {
    where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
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
    },
    orderBy: { firstName: "asc" },
  });

  // All invoices for the dropdown in "Record Payment"
  const allInvoicesRaw = await prisma.feeInvoice.findMany({
    include: { payments: true }
  });

  const allInvoices = allInvoicesRaw.map(inv => {
    const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
    return {
      ...inv,
      balance: inv.amount - paid
    };
  });

  const processedLearners = learners.map(l => {
    const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
    const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
    const balance = billed - paid;

    return {
      id: l.id,
      admissionNo: l.admissionNo,
      name: `${l.firstName} ${l.lastName}`,
      classLevel: l.classLevel,
      billed,
      paid,
      balance,
      parentPhone: l.guardians[0]?.guardian.phone || "No Phone",
    };
  });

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
      currentTab="overview"
      searchParams={searchParams}
      allInvoices={allInvoices}
      allPayments={[]}
    />
  );
}