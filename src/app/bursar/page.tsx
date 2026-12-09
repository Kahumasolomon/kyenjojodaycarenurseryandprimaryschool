import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import BursarClient from "./BursarClient";

export const dynamic = "force-dynamic";

export default async function BursarDashboard({ searchParams }: { searchParams: { year?: string; q?: string; class?: string } }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) redirect("/login");

  const yearFilter = searchParams.year || "";
  const query = searchParams.q || "";
  const classFilter = searchParams.class || "";

  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });
  const feeStructures = await prisma.feeStructure.findMany();

  const where: any = {};
  if (query) where.OR = [{ firstName: { contains: query, mode: "insensitive" } }, { lastName: { contains: query, mode: "insensitive" } }];
  if (classFilter) where.classLevel = classFilter;

  const learnersRaw = await prisma.learnerProfile.findMany({
    where,
    include: {
      invoices: { where: yearFilter ? { academicYear: { name: yearFilter } } : {}, include: { payments: true } },
      guardians: { include: { guardian: true } },
    },
    orderBy: { firstName: "asc" },
  });

  const allInvoicesRaw = await prisma.feeInvoice.findMany({ include: { payments: true } });
  const allInvoices = allInvoicesRaw.map(inv => ({ ...inv, balance: inv.amount - inv.payments.reduce((s, p) => s + p.amount, 0) }));

  const paymentsRaw = await prisma.feePayment.findMany({
    include: { invoice: { include: { learner: true } } },
    orderBy: { createdAt: "desc" }
  });

  const transactions = paymentsRaw.map(p => ({
    id: p.id,
    date: p.createdAt,
    amount: p.amount,
    method: p.method,
    learnerName: `${p.invoice.learner.firstName} ${p.invoice.learner.lastName}`,
    term: p.invoice.term
  }));

  const processedLearners = learnersRaw.map(l => {
    const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
    const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
    return {
      id: l.id, admissionNo: l.admissionNo, name: `${l.firstName} ${l.lastName}`, classLevel: l.classLevel,
      billed, paid, balance: billed - paid, parentPhone: l.guardians[0]?.guardian.phone || "No Phone",
    };
  });

  const stats = {
    totalBilled: processedLearners.reduce((s, l) => s + l.billed, 0),
    totalPaid: processedLearners.reduce((s, l) => s + l.paid, 0),
    totalBalance: processedLearners.reduce((s, l) => s + (l.balance > 0 ? l.balance : 0), 0),
    defaultersCount: processedLearners.filter(l => l.balance > 0).length,
  };

  return (
    <BursarClient 
      user={user} learners={processedLearners} years={years} currentYear={yearFilter} stats={stats} searchParams={searchParams}
      allInvoices={allInvoices} feeStructures={feeStructures} transactions={transactions}
    />
  );
}