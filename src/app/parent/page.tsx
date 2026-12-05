import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ParentDashboard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: user.id },
    include: {
      learners: {
        include: {
          learner: {
            include: { invoices: { include: { payments: true } } }
          },
        },
      },
    },
  });

  if (!guardian) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold text-primary">Parent Portal</h1>
        <p className="mt-4 text-red-600">No guardian profile found. Please contact the school administration.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">Parent Portal</p>
        </div>
        <form action="/api/logout" method="post">
           <button type="submit" className="rounded bg-gray-200 px-3 py-1 text-sm text-gray-800 hover:bg-gray-300">Sign out</button>
        </form>
      </div>

      <div className="space-y-8">
        {guardian.learners.map((link) => {
          const learner = link.learner;
          
          return (
            <div key={learner.id} className="rounded-lg border border-primary/20 bg-white shadow-sm overflow-hidden">
              <div className="bg-primary text-white px-4 py-3">
                <h2 className="text-lg font-semibold">{learner.firstName} {learner.lastName}</h2>
                <p className="text-xs text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel} {learner.stream}</p>
              </div>
              
              <div className="p-4">
                <h3 className="font-semibold text-gray-800 mb-3 border-b pb-2">Fees & Invoices</h3>
                {learner.invoices.length === 0 ? (
                  <p className="text-sm text-gray-500">No fee invoices have been generated yet.</p>
                ) : (
                  <div className="space-y-3">
                    {learner.invoices.map(inv => {
                      const totalPaid = inv.payments.reduce((sum, p) => sum + p.amount, 0);
                      const balance = inv.amount - totalPaid;
                      return (
                        <div key={inv.id} className="flex justify-between items-center bg-gray-50 p-3 rounded text-sm">
                          <div>
                            <p className="font-medium">{inv.term}</p>
                            <p className="text-xs text-gray-500">Total Billed: {inv.amount.toLocaleString()} UGX</p>
                          </div>
                          <div className="text-right">
                            {balance <= 0 ? (
                              <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-bold">Fully Paid</span>
                            ) : (
                              <>
                                <p className="text-xs text-gray-500 mb-1">Balance Due</p>
                                <p className="font-bold text-red-600">{balance.toLocaleString()} UGX</p>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}