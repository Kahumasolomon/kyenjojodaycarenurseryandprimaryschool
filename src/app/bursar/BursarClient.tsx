"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { createInvoiceAction, recordPaymentAction } from "./actions";
import ReceiptModal from "@/components/admin/ReceiptModal";
import PrintListModal from "@/components/admin/PrintListModal";

export default function BursarClient({ 
  user, learners, years, currentYear, stats, searchParams, allInvoices, feeStructures, transactions
}: { 
  user: any, learners: any[], years: any[], currentYear: string, stats: any, searchParams: any, allInvoices: any[], feeStructures: any[], transactions: any[] 
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [payState, payAction] = useFormState(recordPaymentAction, { error: null, success: false });
  const [invState, invAction] = useFormState(createInvoiceAction, { error: null, success: false });
  
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  
  const [invoiceLearnerId, setInvoiceLearnerId] = useState("");
  const [suggestedAmount, setSuggestedAmount] = useState("");

  const handleLearnerChangeForPay = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedLearnerId(id);
    if (id) {
      setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === id && inv.balance > 0));
    } else {
      setLearnerInvoices([]);
    }
  };

  const handleLearnerChangeForInvoice = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setInvoiceLearnerId(id);
    const learner = learners.find(l => l.id === id);
    if (learner) {
      const fee = feeStructures.find(f => f.classLevel === learner.classLevel);
      if (fee) setSuggestedAmount(fee.amount.toString());
      else setSuggestedAmount("");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-gray-900 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-auto bg-white rounded p-1" />
          <div>
            <h1 className="font-bold text-sm">Finance Portal</h1>
            <p className="text-[10px] text-gray-400">Bursar</p>
          </div>
        </div>
        <div className="p-4 space-y-2 flex-1">
          <button onClick={() => setActiveTab("overview")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'overview' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Dashboard</button>
          <button onClick={() => setActiveTab("pay")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'pay' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Record Payment</button>
          <button onClick={() => setActiveTab("invoice")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'invoice' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Create Invoice</button>
          <button onClick={() => setActiveTab("transactions")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'transactions' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>All Transactions</button>
        </div>
        <div className="p-4 border-t border-gray-800">
          <form action="/api/logout" method="post">
            <button type="submit" className="w-full rounded bg-red-600/20 text-red-500 px-3 py-2 text-xs font-bold">Sign Out</button>
          </form>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Welcome, {user.name}</h1>

        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border shadow-sm"><p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p><p className="text-2xl font-bold">{stats.totalBilled.toLocaleString()} UGX</p></div>
              <div className="bg-white p-5 rounded-xl border shadow-sm"><p className="text-xs font-bold text-gray-500 uppercase">Collected</p><p className="text-2xl font-bold text-green-600">{stats.totalPaid.toLocaleString()} UGX</p></div>
              <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-red-500"><p className="text-xs font-bold text-red-500 uppercase">Outstanding</p><p className="text-2xl font-bold text-red-600">{stats.totalBalance.toLocaleString()} UGX</p></div>
              <div className="bg-white p-5 rounded-xl border shadow-sm"><p className="text-xs font-bold text-gray-500 uppercase">Debtors</p><p className="text-2xl font-bold text-orange-500">{stats.defaultersCount} Learners</p></div>
            </div>

            <div className="bg-white p-4 rounded-xl border shadow-sm flex justify-between items-center">
              <h2 className="font-bold text-gray-800">Outstanding Balances</h2>
              <PrintListModal data={learners.filter(l => l.balance > 0)} year={currentYear || "Current"} title="Debtors List" />
            </div>

            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b"><tr><th className="p-3">Learner</th><th className="p-3">Class</th><th className="p-3 text-right">Balance</th><th className="p-3 text-right">Action</th></tr></thead>
                <tbody className="divide-y">
                  {learners.filter(l => l.balance > 0).map(l => (
                    <tr key={l.id}>
                      <td className="p-3 font-bold">{l.name}</td>
                      <td className="p-3">{l.classLevel}</td>
                      <td className="p-3 text-right font-bold text-red-600">{l.balance.toLocaleString()}</td>
                      <td className="p-3 text-right"><a href={`tel:${l.parentPhone}`} className="bg-blue-50 text-blue-600 px-3 py-1 rounded text-xs font-bold">Call Parent</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "pay" && (
          <div className="max-w-2xl bg-white p-6 rounded-xl border shadow-sm animate-in slide-in-from-bottom-4">
            <h2 className="text-xl font-bold mb-4">Record Payment</h2>
            <form action={payAction} className="space-y-4">
              <select required name="learnerId" value={selectedLearnerId} onChange={handleLearnerChangeForPay} className="w-full rounded border p-3 text-sm">
                <option value="">-- Select Learner --</option>
                {learners.map(l => <option key={l.id} value={l.id}>{l.name} ({l.admissionNo})</option>)}
              </select>

              {selectedLearnerId && learnerInvoices.length === 0 && <p className="text-yellow-700 bg-yellow-50 p-2 text-sm rounded">No unpaid invoices. Create one first.</p>}

              {learnerInvoices.length > 0 && (
                <>
                  <select required name="invoiceId" className="w-full rounded border p-3 text-sm">
                    <option value="">-- Select Invoice --</option>
                    {learnerInvoices.map(inv => <option key={inv.id} value={inv.id}>{inv.term} - Bal: {inv.balance.toLocaleString()}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="number" name="amount" placeholder="Amount (UGX)" required className="rounded border p-3 text-sm" />
                    <select name="method" className="rounded border p-3 text-sm">
                      <option value="CASH">Cash</option>
                      <option value="MOBILE_MONEY">Mobile Money</option>
                    </select>
                  </div>
                  {payState?.error && <p className="text-red-600 font-bold text-sm">{payState.error}</p>}
                  <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black">Save & Generate Receipt</button>
                </>
              )}
            </form>
            {payState?.success && payState.receiptId && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex justify-between items-center">
                <p className="text-green-800 font-bold">Payment recorded!</p>
                <ReceiptModal paymentId={payState.receiptId} buttonText="Print Receipt" />
              </div>
            )}
          </div>
        )}

        {activeTab === "invoice" && (
          <div className="max-w-2xl bg-white p-6 rounded-xl border shadow-sm animate-in slide-in-from-bottom-4">
            <h2 className="text-xl font-bold mb-4">Create Invoice</h2>
            <p className="text-xs text-gray-500 mb-4">Selecting a learner will automatically suggest the standard school fee for their class.</p>
            <form action={invAction} className="space-y-4">
              <select required name="learnerId" value={invoiceLearnerId} onChange={handleLearnerChangeForInvoice} className="w-full rounded border p-3 text-sm">
                <option value="">-- Select Learner --</option>
                {learners.map(l => <option key={l.id} value={l.id}>{l.name} - {l.classLevel}</option>)}
              </select>
              
              <div className="grid grid-cols-2 gap-4">
                <input name="term" placeholder="Term (e.g. Term 1)" required className="rounded border p-3 text-sm" />
                <input type="number" name="amount" value={suggestedAmount} onChange={(e) => setSuggestedAmount(e.target.value)} placeholder="Amount" required className="rounded border p-3 text-sm border-primary/50 bg-blue-50/30" />
              </div>
              
              <select name="yearId" className="w-full rounded border p-3 text-sm">
                <option value="">-- Current Year --</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
              </select>

              {invState?.success && <p className="text-green-600 font-bold text-sm">Invoice Generated!</p>}
              <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark">Generate Invoice</button>
            </form>
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="bg-white rounded-xl border shadow-sm animate-in fade-in">
            <div className="p-4 border-b bg-gray-50 font-bold">Transaction Ledger</div>
            <table className="w-full text-left text-sm">
              <thead className="border-b"><tr><th className="p-3">Date</th><th className="p-3">Learner</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Receipt</th></tr></thead>
              <tbody className="divide-y">
                {transactions.map(t => (
                  <tr key={t.id}>
                    <td className="p-3">{new Date(t.date).toLocaleDateString()}</td>
                    <td className="p-3 font-semibold">{t.learnerName}</td>
                    <td className="p-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">{t.method}</span></td>
                    <td className="p-3 text-right font-bold text-green-600">{t.amount.toLocaleString()}</td>
                    <td className="p-3 text-right"><ReceiptModal paymentId={t.id} buttonStyle="icon" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}