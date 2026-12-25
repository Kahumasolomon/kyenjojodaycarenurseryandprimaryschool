import { requireFinanceAccess } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import FinanceClient from "./FinanceClient";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const financeUser = await requireFinanceAccess();
  const settings = await getPublicSettings();

  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });
  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });
  const terms = await prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] });
  const currentYear = years.find((year) => year.isCurrent);
  const currentTerm = currentYear ? await getCurrentAcademicTerm(currentYear.id) : null;
  const feeStructures = await prisma.feeStructure.findMany();

  const allInvoicesRaw = await prisma.feeInvoice.findMany({ 
    include: { payments: true, learner: true, academicYear: true },
    orderBy: { createdAt: "desc" }
  });
  
  const allInvoices = allInvoicesRaw.map(inv => {
    const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
    return { ...inv, paid, balance: inv.amount - paid };
  });

  const allPayments = await prisma.feePayment.findMany({
    include: { invoice: { include: { learner: true, academicYear: true } } },
    orderBy: { createdAt: "desc" }
  });

  const totalBilled = allInvoices.reduce((s, i) => s + i.amount, 0);
  const totalPaid = allPayments.reduce((s, p) => s + p.amount, 0);
  const totalBalance = totalBilled - totalPaid;

  // Build history map for clickable links
  const learnerHistoryMap: Record<string, any> = {};
  learners.forEach(l => {
    const lInvoices = allInvoices.filter(inv => inv.learnerId === l.id);
    learnerHistoryMap[l.id] = {
      id: l.id,
      name: `${l.firstName} ${l.lastName}`,
      admissionNo: l.admissionNo,
      classLevel: l.classLevel,
      photoUrl: l.photoUrl,
      allInvoices: lInvoices.map(inv => ({
        id: inv.id,
        term: inv.term,
        amount: inv.amount,
        paid: inv.paid,
        balance: inv.balance,
        date: inv.createdAt,
        payments: inv.payments.map(p => ({ date: p.createdAt, amount: p.amount, method: p.method }))
      }))
    };
  });

  return (
    <FinanceClient 
      schoolName={settings.school_name}
      motto={settings.motto}
      location={settings.location}
      phone={settings.phone}
      email={settings.email}
      isAdmin={financeUser.role === "ADMIN"}
      logoPath={settings.logo_path}
      learners={learners}
      years={years}
      terms={terms}
      currentTermId={currentTerm?.id || null}
      feeStructures={feeStructures}
      allInvoices={allInvoices}
      allPayments={allPayments}
      stats={{ totalBilled, totalPaid, totalBalance }}
      learnerHistoryMap={learnerHistoryMap}
    />
  );
}