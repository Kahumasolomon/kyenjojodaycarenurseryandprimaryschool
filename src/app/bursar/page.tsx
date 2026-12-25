import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import BursarClient from "./BursarClient";
import NotificationBell from "@/components/NotificationBell";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function BursarDashboard({ 
  searchParams 
}: { 
  searchParams: { year?: string; class?: string; sex?: string } 
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const settings = await getPublicSettings();
  const yearFilter = searchParams.year || "";
  const classFilter = searchParams.class || "";
  const sexFilter = searchParams.sex || "";

  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });
  const terms = await prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYearId: "desc" }, { termNumber: "asc" }] });
  const currentYear = years.find((year) => year.isCurrent);
  const currentTerm = currentYear ? await getCurrentAcademicTerm(currentYear.id) : null;
  const feeStructures = await prisma.feeStructure.findMany();

  const where: any = {};
  if (classFilter) where.classLevel = classFilter;
  if (sexFilter) where.sex = sexFilter;

  const learnersRaw = await prisma.learnerProfile.findMany({
    where,
    include: {
      invoices: { 
        where: yearFilter ? { academicYear: { name: yearFilter } } : {}, 
        include: { payments: true } 
      },
      guardians: { 
        include: { guardian: { include: { user: true } } } 
      },
    },
    orderBy: { firstName: "asc" },
  });

  const allLearnersRaw = await prisma.learnerProfile.findMany({
    include: {
      invoices: { include: { payments: true } }
    }
  });

  const learnerHistoryMap: Record<string, any> = {};
  allLearnersRaw.forEach(l => {
    learnerHistoryMap[l.id] = {
      id: l.id,
      name: `${l.firstName} ${l.lastName}`,
      admissionNo: l.admissionNo,
      classLevel: l.classLevel,
      photoUrl: l.photoUrl,
      allInvoices: l.invoices.map(inv => ({
        id: inv.id,
        term: inv.term,
        amount: inv.amount,
        paid: inv.payments.reduce((s, p) => s + p.amount, 0),
        balance: inv.amount - inv.payments.reduce((s, p) => s + p.amount, 0),
        date: inv.createdAt,
        payments: inv.payments.map(p => ({ date: p.createdAt, amount: p.amount, method: p.method }))
      }))
    };
  });

  const allInvoicesRaw = await prisma.feeInvoice.findMany({ include: { payments: true, learner: true } });
  const allInvoices = allInvoicesRaw.map(inv => ({ 
    ...inv, 
    balance: inv.amount - inv.payments.reduce((s, p) => s + p.amount, 0) 
  }));

  // UPDATED: Fetch transaction metadata for filtering
  const paymentsRaw = await prisma.feePayment.findMany({
    include: { 
      invoice: { 
        include: { 
          learner: true,
          academicYear: true 
        } 
      } 
    },
    orderBy: { createdAt: "desc" }
  });

  const transactions = paymentsRaw.map(p => ({
    id: p.id,
    date: p.createdAt,
    amount: p.amount,
    method: p.method,
    reference: p.reference,
    term: p.invoice.term,
    learnerId: p.invoice.learner.id,
    learnerName: `${p.invoice.learner.firstName} ${p.invoice.learner.lastName}`,
    admissionNo: p.invoice.learner.admissionNo,
    photoUrl: p.invoice.learner.photoUrl,
    classLevel: p.invoice.learner.classLevel,
    sex: p.invoice.learner.sex || "N/A",
    yearName: p.invoice.academicYear?.name || "Current",
  }));

  const processedLearners = learnersRaw.map(l => {
    const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
    const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
    const primaryGuardian = l.guardians[0]?.guardian;
    
    return {
      id: l.id, 
      admissionNo: l.admissionNo, 
      name: `${l.firstName} ${l.lastName}`, 
      classLevel: l.classLevel,
      sex: l.sex || "N/A",
      photoUrl: l.photoUrl,
      billed, 
      paid, 
      balance: billed - paid, 
      parentName: primaryGuardian?.user?.name || "N/A",
      parentPhone: primaryGuardian?.phone || "No Phone",
    };
  });

  const totalBilled = processedLearners.reduce((s, l) => s + l.billed, 0);
  const totalPaid = processedLearners.reduce((s, l) => s + l.paid, 0);
  const totalBalance = processedLearners.reduce((s, l) => s + (l.balance > 0 ? l.balance : 0), 0);
  const defaultersCount = processedLearners.filter(l => l.balance > 0).length;

  const classPerformance: Record<string, { billed: number, paid: number, balance: number }> = {};
  processedLearners.forEach(l => {
    if (!classPerformance[l.classLevel]) {
      classPerformance[l.classLevel] = { billed: 0, paid: 0, balance: 0 };
    }
    classPerformance[l.classLevel].billed += l.billed;
    classPerformance[l.classLevel].paid += l.paid;
    classPerformance[l.classLevel].balance += l.balance > 0 ? l.balance : 0;
  });

  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <>
    <BursarClient 
      schoolName={settings.school_name}
      motto={settings.motto}
      location={settings.location}
      phone={settings.phone}
      email={settings.email}
      logoPath={settings.logo_path}
      user={user} 
      learners={processedLearners} 
      years={years}
      terms={terms}
      currentTermId={currentTerm?.id || null}
      currentYear={yearFilter} 
      currentClass={classFilter}
      currentSex={sexFilter}
      classes={classes}
      stats={{ totalBilled, totalPaid, totalBalance, defaultersCount }}
      allInvoices={allInvoices} 
      feeStructures={feeStructures} 
      transactions={transactions}
      classPerformance={classPerformance}
      learnerHistoryMap={learnerHistoryMap}
      notificationBell={<NotificationBell />}
    />
    </>
  );
}