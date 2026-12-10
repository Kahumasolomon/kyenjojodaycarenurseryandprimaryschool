"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { createInvoiceAction, recordPaymentAction } from "./actions";
import ReceiptModal from "@/components/admin/ReceiptModal";
import PrintListModal from "@/components/admin/PrintListModal";

export default function BursarClient({ 
  user, learners, years, currentYear, currentClass, classes, stats, allInvoices, feeStructures, transactions, classPerformance
}: { 
  user: any, learners: any[], years: any[], currentYear: string, currentClass: string, classes: string[], stats: any, allInvoices: any[], feeStructures: any[], transactions: any[], classPerformance: any 
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [activeTab, setActiveTab] = useState("overview");
  const [showPayModal, setShowPayModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  // Payment Form State
  const [payState, payAction] = useFormState(recordPaymentAction, { error: null, success: false });
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  const [paySearch, setPaySearch] = useState("");

  // Invoice Form State
  const [invState, invAction] = useFormState(createInvoiceAction, { error: null, success: false });
  const [invoiceLearnerId, setInvoiceLearnerId] = useState("");
  const [suggestedAmount, setSuggestedAmount] = useState("");
  const [invSearch, setInvSearch] = useState("");

  const handleFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/bursar?${params.toString()}`);
  };

  const filteredPayLearners = learners.filter(l => 
    l.name.toLowerCase().includes(paySearch.toLowerCase()) || 
    l.admissionNo.toLowerCase().includes(paySearch.toLowerCase())
  ).slice(0, 5);

  const filteredInvLearners = learners.filter(l => 
    l.name.toLowerCase().includes(invSearch.toLowerCase()) || 
    l.admissionNo.toLowerCase().includes(invSearch.toLowerCase())
  ).slice(0, 5);

  const handleSelectLearnerForPay = (id: string) => {
    setSelectedLearnerId(id);
    setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === id && inv.balance > 0));
    const learner = learners.find(l => l.id === id);
    if (learner) setPaySearch(learner.name);
  };

  const handleSelectLearnerForInvoice = (id: string) => {
    setInvoiceLearnerId(id);
    const learner = learners.find(l => l.id === id);
    if (learner) {
      setInvSearch(learner.name);
      const fee = feeStructures.find(f => f.classLevel === learner.classLevel);
      if (fee) setSuggestedAmount(fee.amount.toString());
      else setSuggestedAmount("");
    }
  };

  const handleCloseModals = () => {
    setShowPayModal(false);
    setShowInvoiceModal(false);
    setPaySearch(""); setInvSearch(""); setSelectedLearnerId(""); setInvoiceLearnerId(""); setLearnerInvoices([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row relative">
      
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-gray-900 text-white flex flex-col shrink-0 md:h-screen md:sticky md:top-0">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-auto bg-white rounded p-1" />
          <div>
            <h1 className="font-bold text-sm">Finance Portal</h1>
            <p className="text-[10px] text-gray-400">Bursar</p>
          </div>
        </div>
        <div className="p-4 space-y-2 flex-1">
          <button onClick={() => setActiveTab("overview")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'overview' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Dashboard Overview</button>
          <button onClick={() => setActiveTab("invoices")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'invoices' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Invoices</button>
          <button onClick={() => setActiveTab("transactions")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'transactions' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Payment Ledger</button>
          <button onClick={() => setActiveTab("debtors")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'debtors' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Debtors (Owing)</button>
        </div>
        <div className="p-4 border-t border-gray-800">
          <div className="text-xs text-gray-400 mb-2">Logged in as:</div>
          <div className="text-sm font-bold mb-3">{user.name}</div>
          <form action="/api/logout" method="post">
            <button type="submit" className="w-full rounded bg-red-600/20 text-red-500 px-3 py-2 text-xs font-bold hover:bg-red-600/30 transition">Sign Out</button>
          </form>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-4 sm:p-8 h-screen overflow-y-auto">
        
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Finance Management</h1>
            <p className="text-sm text-gray-500">Manage fees, invoices, and transactions.</p>
          </div>
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <button onClick={() => setShowInvoiceModal(true)} className="flex-1 lg:flex-none rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition">
              + Create Invoice
            </button>
            <button onClick={() => setShowPayModal(true)} className="flex-1 lg:flex-none rounded-md bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark shadow-sm transition">
              + Record Payment
            </button>
          </div>
        </div>

        {/* GLOBAL FILTER BAR */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-500 mb-1">Academic Year</label>
            <select value={currentYear} onChange={(e) => handleFilter("year", e.target.value)} className="w-full rounded border p-2.5 text-sm font-semibold">
              <option value="">All Years</option>
              {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-500 mb-1">Class Filter</label>
            <select value={currentClass} onChange={(e) => handleFilter("class", e.target.value)} className="w-full rounded border p-2.5 text-sm font-semibold">
              <option value="">All Classes</option>
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* TAB CONTENT: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in">
            {/* STAT CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-primary">
                <p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p>
                <p className="text-2xl font-bold mt-1">{stats.totalBilled.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-green-500">
                <p className="text-xs font-bold text-gray-500 uppercase">Collected</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{stats.totalPaid.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-red-500">
                <p className="text-xs font-bold text-gray-500 uppercase">Outstanding</p>
                <p className="text-2xl font-bold text-red-600 mt-1">{stats.totalBalance.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-orange-500">
                <p className="text-xs font-bold text-gray-500 uppercase">Debtors</p>
                <p className="text-2xl font-bold text-orange-500 mt-1">{stats.defaultersCount} Learners</p>
              </div>
            </div>

            {/* CLASS PERFORMANCE CHART */}
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <h2 className="text-lg font-bold text-gray-800 mb-6">Fee Collection by Class</h2>
              <div className="space-y-5">
                {Object.entries(classPerformance).map(([className, data]) => {
                  const percent = data.billed > 0 ? Math.round((data.paid / data.billed) * 100) : 0;
                  return (
                    <div key={className}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-bold text-gray-700">{className}</span>
                        <span className="font-semibold text-gray-500">{percent}% Collected</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3 flex overflow-hidden">
                        <div className="bg-green-500 h-3 rounded-l-full" style={{ width: `${percent}%` }}></div>
                        <div className="bg-red-400 h-3 rounded-r-full" style={{ width: `${100 - percent}%` }}></div>
                      </div>
                      <div className="flex justify-between text-xs mt-1 text-gray-500">
                        <span>Paid: {data.paid.toLocaleString()}</span>
                        <span>Bal: {data.balance.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
                {Object.keys(classPerformance).length === 0 && <p className="text-sm text-gray-500">No data to display.</p>}
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: INVOICES */}
        {activeTab === "invoices" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3">Learner</th>
                  <th className="p-3">Term</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {allInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="p-3 font-bold">{inv.learner.firstName} {inv.learner.lastName}</td>
                    <td className="p-3">{inv.term}</td>
                    <td className="p-3 text-right font-semibold">{inv.amount.toLocaleString()} UGX</td>
                    <td className="p-3 text-right">
                      {inv.balance <= 0 ? <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">PAID</span> : <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">OWING</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB CONTENT: TRANSACTIONS */}
        {activeTab === "transactions" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Learner</th>
                  <th className="p-3">Method</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3 text-gray-500">{new Date(t.date).toLocaleDateString()}</td>
                    <td className="p-3 font-bold">{t.learnerName}</td>
                    <td className="p-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">{t.method}</span></td>
                    <td className="p-3 text-right font-bold text-green-600">{t.amount.toLocaleString()} UGX</td>
                    <td className="p-3 text-right"><ReceiptModal paymentId={t.id} buttonStyle="icon" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB CONTENT: DEBTORS */}
        {activeTab === "debtors" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
              <h2 className="font-bold text-red-600">Outstanding Balances (Debtors)</h2>
              <PrintListModal data={learners.filter(l => l.balance > 0)} year={currentYear || "Current"} title="Debtors List" />
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b">
                <tr>
                  <th className="p-3">Learner</th>
                  <th className="p-3">Class</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3">Parent Contact</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {learners.filter(l => l.balance > 0).map(l => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="p-3 font-bold">{l.name} <span className="text-xs text-gray-500 font-normal">({l.admissionNo})</span></td>
                    <td className="p-3">{l.classLevel}</td>
                    <td className="p-3 text-right font-bold text-red-600">{l.balance.toLocaleString()}</td>
                    <td className="p-3"><p className="text-sm font-semibold">{l.parentName}</p><p className="text-xs text-gray-500">{l.parentPhone}</p></td>
                    <td className="p-3 text-right"><a href={`tel:${l.parentPhone}`} className="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md font-bold text-xs hover:bg-blue-100 transition">Call</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </main>

      {/* MODALS REMAIN THE SAME AS PREVIOUS STEP */}
      {/* MODAL: RECORD PAYMENT */}
      {showPayModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Record Payment</h3>
              <button onClick={handleCloseModals} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={payAction} className="space-y-4">
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <input type="text" placeholder="Type name or adm no..." value={paySearch} onChange={(e) => setPaySearch(e.target.value)} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                  {paySearch && !selectedLearnerId && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                      {filteredPayLearners.map(l => (
                        <div key={l.id} onClick={() => handleSelectLearnerForPay(l.id)} className="p-2 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-0"><span className="font-bold">{l.name}</span> ({l.admissionNo})</div>
                      ))}
                    </div>
                  )}
                  <input type="hidden" name="learnerId" value={selectedLearnerId} required />
                </div>

                {selectedLearnerId && learnerInvoices.length === 0 && <p className="text-yellow-700 bg-yellow-50 p-2 text-sm rounded font-semibold">No unpaid invoices. Create one first.</p>}

                {learnerInvoices.length > 0 && (
                  <>
                    <select required name="invoiceId" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">-- Select Invoice --</option>
                      {learnerInvoices.map(inv => <option key={inv.id} value={inv.id}>{inv.term} - Bal: {inv.balance.toLocaleString()}</option>)}
                    </select>
                    <div className="grid grid-cols-2 gap-4">
                      <input type="number" name="amount" placeholder="Amount (UGX)" required className="rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                      <select name="method" className="rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                        <option value="CASH">Cash</option>
                        <option value="MOBILE_MONEY">Mobile Money</option>
                      </select>
                    </div>
                    {payState?.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{payState.error}</p>}
                    <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black transition">Save Payment</button>
                  </>
                )}
              </form>
              {payState?.success && payState.receiptId && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex flex-col items-center gap-2 text-center">
                  <p className="text-green-800 font-bold">Payment Recorded!</p>
                  <ReceiptModal paymentId={payState.receiptId} buttonText="Print Receipt Now" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE INVOICE */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Create Fee Invoice</h3>
              <button onClick={handleCloseModals} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={invAction} className="space-y-4">
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <input type="text" placeholder="Type name or adm no..." value={invSearch} onChange={(e) => setInvSearch(e.target.value)} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                  {invSearch && !invoiceLearnerId && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                      {filteredInvLearners.map(l => (
                        <div key={l.id} onClick={() => handleSelectLearnerForInvoice(l.id)} className="p-2 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-0"><span className="font-bold">{l.name}</span> ({l.admissionNo}) - {l.classLevel}</div>
                      ))}
                    </div>
                  )}
                  <input type="hidden" name="learnerId" value={invoiceLearnerId} required />
                </div>

                {invoiceLearnerId && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                        <input name="term" placeholder="e.g. Term 1" required className="w-full rounded border p-3 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                        <input type="number" name="amount" value={suggestedAmount} onChange={(e) => setSuggestedAmount(e.target.value)} required className="w-full rounded border p-3 text-sm border-primary/50 bg-blue-50/30" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Year</label>
                      <select name="yearId" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                        <option value="">-- Current Year --</option>
                        {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
                      </select>
                    </div>
                    {invState?.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{invState.error}</p>}
                    {invState?.success && <p className="text-green-600 font-bold text-sm bg-green-50 p-2 rounded">Invoice Generated!</p>}
                    <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition">Generate Invoice</button>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}