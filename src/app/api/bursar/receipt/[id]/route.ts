import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payment = await prisma.feePayment.findUnique({
      where: { id: params.id },
      include: { invoice: { include: { learner: true } } }
    });

    if (!payment) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const allPayments = await prisma.feePayment.aggregate({
      where: { invoiceId: payment.invoiceId },
      _sum: { amount: true }
    });
    
    const totalPaid = allPayments._sum.amount || 0;
    const balance = payment.invoice.amount - totalPaid;

    const settings = await getPublicSettings();

    return NextResponse.json({
      schoolName: settings.school_name,
      motto: settings.motto,
      location: settings.location,
      phone: settings.phone,
      email: settings.email,
      receiptNo: `RCPT-${payment.id.slice(0, 6).toUpperCase()}`,
      date: new Date(payment.createdAt).toLocaleDateString(),
      learnerName: `${payment.invoice.learner.firstName} ${payment.invoice.learner.lastName}`,
      admissionNo: payment.invoice.learner.admissionNo,
      classLevel: payment.invoice.learner.classLevel,
      photoUrl: payment.invoice.learner.photoUrl,
      term: payment.invoice.term,
      amount: payment.amount,
      method: payment.method,
      balance: balance > 0 ? balance : 0,
    });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}