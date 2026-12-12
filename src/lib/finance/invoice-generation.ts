import { prisma } from "@/lib/db";

export async function generateTermInvoices(input: {
  academicYearId: string;
  term: string;
  source: "ADMIN" | "SCHEDULED";
  classLevel?: string;
}) {
  const { academicYearId, term, source, classLevel } = input;
  return prisma.$transaction(async (tx) => {
    const enrollments = await tx.enrollment.findMany({
      where: { academicYearId, status: "ACTIVE", learner: { status: "ACTIVE" }, ...(classLevel ? { classLevel } : {}) },
      include: { learner: { select: { id: true, boardingStatus: true } } },
    });
    const learnerIds = enrollments.map((enrollment) => enrollment.learnerId);
    const [fees, existing] = await Promise.all([
      tx.feeStructure.findMany({
        where: {
          term: { equals: term, mode: "insensitive" },
          OR: [{ academicYearId }, { academicYearId: null }],
        },
      }),
      learnerIds.length
        ? tx.feeInvoice.findMany({
            where: { academicYearId, term: { equals: term, mode: "insensitive" }, learnerId: { in: learnerIds } },
            select: { learnerId: true },
          })
        : Promise.resolve([]),
    ]);
    const existingIds = new Set(existing.map((invoice) => invoice.learnerId));
    const getFee = (classLevel: string, boarding: string) =>
      fees.find((fee) => fee.classLevel === classLevel && fee.boardingStatus === boarding && fee.academicYearId === academicYearId) ??
      fees.find((fee) => fee.classLevel === classLevel && fee.boardingStatus === boarding && fee.academicYearId === null) ??
      fees.find((fee) => fee.classLevel === classLevel && fee.boardingStatus === "ALL" && fee.academicYearId === academicYearId) ??
      fees.find((fee) => fee.classLevel === classLevel && fee.boardingStatus === "ALL" && fee.academicYearId === null);

    const invoices: { learnerId: string; academicYearId: string; term: string; amount: number }[] = [];
    let skippedCount = 0;
    let missingFeeCount = 0;
    for (const enrollment of enrollments) {
      if (existingIds.has(enrollment.learnerId)) { skippedCount++; continue; }
      const fee = getFee(enrollment.classLevel, enrollment.learner.boardingStatus || "DAY");
      if (!fee) { missingFeeCount++; continue; }
      invoices.push({ learnerId: enrollment.learnerId, academicYearId, term, amount: fee.amount });
    }
    const inserted = invoices.length
      ? await tx.feeInvoice.createMany({ data: invoices, skipDuplicates: true })
      : { count: 0 };
    skippedCount += invoices.length - inserted.count;
    await tx.invoiceGenerationRun.create({
      data: {
        academicYearId,
        term,
        source,
        status: "COMPLETED",
        createdCount: inserted.count,
        skippedCount,
        missingFeeCount,
      },
    });
    return { createdCount: inserted.count, skippedCount, missingFeeCount, eligibleCount: enrollments.length };
  });
}

export async function previewTermInvoices(input: {
  academicYearId: string;
  term: string;
  classLevel?: string;
}) {
  const { academicYearId, term, classLevel } = input;
  const enrollments = await prisma.enrollment.findMany({
    where: { academicYearId, status: "ACTIVE", learner: { status: "ACTIVE" }, ...(classLevel ? { classLevel } : {}) },
    include: { learner: { select: { id: true, boardingStatus: true } } },
  });
  const learnerIds = enrollments.map((enrollment) => enrollment.learnerId);
  const [fees, existing] = await Promise.all([
    prisma.feeStructure.findMany({
      where: { term: { equals: term, mode: "insensitive" }, OR: [{ academicYearId }, { academicYearId: null }] },
    }),
    learnerIds.length
      ? prisma.feeInvoice.findMany({
          where: { academicYearId, term: { equals: term, mode: "insensitive" }, learnerId: { in: learnerIds } },
          select: { learnerId: true },
        })
      : Promise.resolve([]),
  ]);
  const existingIds = new Set(existing.map((invoice) => invoice.learnerId));
  const findFee = (className: string, boarding: string) =>
    fees.find((fee) => fee.classLevel === className && fee.boardingStatus === boarding && fee.academicYearId === academicYearId) ??
    fees.find((fee) => fee.classLevel === className && fee.boardingStatus === boarding && fee.academicYearId === null) ??
    fees.find((fee) => fee.classLevel === className && fee.boardingStatus === "ALL" && fee.academicYearId === academicYearId) ??
    fees.find((fee) => fee.classLevel === className && fee.boardingStatus === "ALL" && fee.academicYearId === null);
  let alreadyInvoiced = 0;
  let missingFeeCount = 0;
  let invoiceCount = 0;
  let totalAmount = 0;
  for (const enrollment of enrollments) {
    if (existingIds.has(enrollment.learnerId)) { alreadyInvoiced++; continue; }
    const fee = findFee(enrollment.classLevel, enrollment.learner.boardingStatus || "DAY");
    if (!fee) { missingFeeCount++; continue; }
    invoiceCount++;
    totalAmount += fee.amount;
  }
  return { eligibleCount: enrollments.length, invoiceCount, alreadyInvoiced, missingFeeCount, totalAmount };
}
