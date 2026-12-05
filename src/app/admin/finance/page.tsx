import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { InvoiceForm, PaymentForm } from "@/components/admin/FinanceForms";
import { createInvoiceAction, recordPaymentAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  await requireAdmin();
  
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });
  const invoices = await prisma.feeInvoice.findMany({
    include: { learner: true, payments: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-primary mb-6">Fees & Finance</h1>
      
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <InvoiceForm action={createInvoiceAction} learners={learners} />
        </div>

        <div className="md:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-primary">Recent Invoices</h2>
          {invoices.length === 0 && <p className="text-sm text-gray-500">No invoices generated yet.</p>}
          
          {invoices.map((inv) => {
            const totalPaid = inv.payments.reduce((sum, p) => sum + p.amount, 0);
            const balance = inv.amount - totalPaid;
            const isPaid = balance <= 0;

            return (
              <div key={inv.id} className="rounded border border-gray-200 bg-white p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-primary">{inv.learner.firstName} {inv.learner.lastName}</h3>
                    <p className="text-sm text-gray-600">{inv.term}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{inv.amount.toLocaleString()} UGX</p>
                    <p className={`text-xs font-semibold ${isPaid ? 'text-green-600' : 'text-red-600'}`}>
                      Balance: {balance.toLocaleString()} UGX
                    </p>
                  </div>
                </div>
                
                <div className="text-xs text-gray-500 mb-2">
                  Paid so far: {totalPaid.toLocaleString()} UGX
                </div>

                {!isPaid && <PaymentForm action={recordPaymentAction} invoiceId={inv.id} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}