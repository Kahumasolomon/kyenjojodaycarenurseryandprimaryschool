"use client";

import { useState, useMemo } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CurrencyInput from "@/components/admin/CurrencyInput";
import LearnerSearchInput from "@/components/admin/LearnerSearchInput";
import { 
  createAdminInvoiceAction, 
  recordAdminPaymentAction, 
  deletePaymentAction, 
  deleteInvoiceAction 
} from "./actions";

export default function FinanceClient({ 
  learners, years, feeStructures, allInvoices, allPayments, stats, learnerHistoryMap
}: { 
  learners: any[], years: any[], feeStructures: any[], allInvoices: any[], allPayments: any[], stats: any, learnerHistoryMap: Record<string, any>
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  
  // Global Search
  const [globalSearch, setGlobalSearch] = useState("");

  // Modals
  const [showPayModal, setShowPayModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedHistoryLearnerId, setSelectedHistoryLearnerId] = useState<string | null>(null);

  // Forms
  const [invState, invAction] = useFormState(createAdminInvoiceAction, { error: null, success: false });
  const [payState, payAction] = useFormState(recordAdminPaymentAction, { error: null, success: false });

  // Selection States
  const [invoiceLearnerId, setInvoiceLearnerId] = useState("");
  const [suggestedAmount, setSuggestedAmount] = useState("");
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  const [preSelectedInvoiceId, setPreSelectedInvoiceId] = useState("");

  const handleSelectLearnerForInvoice = (id: string) => {
    setInvoiceLearnerId(id);
    const learner = learners.find(l => l.id === id);
    if (learner) {
      const fee = feeStructures.find(f => f.classLevel === learner.classLevel);
      if (fee) setSuggestedAmount(fee.amount.toString());
      else setSuggestedAmount("");
    }
  };

  const handleSelectLearnerForPay = (id: string) => {
    setSelectedLearnerId(id);
    setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === id && inv.balance > 0));
  };

  // Click "OWING" to pay specific invoice
  const handlePaySpecificInvoice = (learnerId: string, invoiceId: string) => {
    setSelectedLearnerId(learnerId);
    setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === learnerId && inv.balance > 0));
    setPreSelectedInvoiceId(invoiceId);
    setSelectedHistoryLearnerId(null);
    setShowPayModal(true);
  };

  const closeModals = () => {
    setShowInvoiceModal(false);
    setShowPayModal(false);
    setInvoiceLearnerId(""); setSelectedLearnerId(""); setSuggestedAmount(""); setLearnerInvoices([]); setPreSelectedInvoiceId("");
  };

  // --- FILTERING LOGIC ---
  const filteredInvoices = useMemo(() => {
    if (!globalSearch) return allInvoices;
    const lower = globalSearch.toLowerCase();
    return allInvoices.filter(inv => 
      inv.learner.firstName.toLowerCase().includes(lower) || 
      inv.learner.lastName.toLowerCase().includes(lower) ||
      inv.learner.admissionNo.toLowerCase().includes(lower) ||
      inv.term.toLowerCase().includes(lower) ||
      inv.amount.toString().includes(lower)
    );
  }, [allInvoices, globalSearch]);

  const filteredPayments = useMemo(() => {
    if (!globalSearch) return allPayments;
    const lower = globalSearch.toLowerCase();
    return allPayments.filter(p => 
      p.invoice.learner.firstName.toLowerCase().includes(lower) || 
      p.invoice.learner.lastName.toLowerCase().includes(lower) ||
      p.invoice.learner.admissionNo.toLowerCase().includes(lower) ||
      p.invoice.term.toLowerCase().includes(lower) ||
      p.amount.toString().includes(lower)
    );
  }, [allPayments, globalSearch]);

  const selectedHistoryLearner = selectedHistoryLearnerId ? learnerHistoryMap[selectedHistoryLearnerId] : null;
  const percentCollected = stats.totalBilled > 0 ? Math.min(100, Math.round((stats.totalPaid / stats.totalBilled) * 100)) : 0;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Admin Finance</h1>
          <p className="text-sm text-gray-500">Monitor transactions and manage fee structures.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/finance/settings" className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition">
            Fee Settings
          </Link>
          <button onClick={() => setShowPayModal(true)} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark shadow-sm transition">
            + Record Payment
          </button>
          <button onClick={() => setShowInvoiceModal(true)} className="rounded-md bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-black shadow-sm transition">
            + Invoice
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-2 border-b">
        {["overview", "invoices", "payments"].map(tab => (
          <button key={tab} onClick={() => { setActiveTab(tab); setGlobalSearch(""); }} className={`px-4 py-2 text-sm font-bold border-b-2 transition ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* GLOBAL SEARCH BAR (Hidden on Overview) */}
      {activeTab !== "overview" && (
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <input 
              type="text" 
              placeholder={`Search ${activeTab} by name, amount, term...`} 
              value={globalSearch} 
              onChange={(e) => setGlobalSearch(e.target.value)} 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border-gray-300 bg-gray-50 text-sm focus:ring-2 focus:ring-primary focus:bg-white transition" 
            />
          </div>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-bold text-gray-800 mb-2">School Fee Collection Progress</h2>
            <p className="text-sm text-gray-500 mb-4">We have collected {percentCollected}% of the total expected fees.</p>
            <div className="w-full bg-gray-100 rounded-full h-8 overflow-hidden relative">
              <div className="bg-gradient-to-r from-primary-light to-primary h-8 rounded-full transition-all duration-1000" style={{ width: `${percentCollected}%` }}></div>
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                {stats.totalPaid.toLocaleString()} / {stats.totalBilled.toLocaleString()} UGX
              </div>
            </div>
            <div className="flex justify-between text-xs font-bold text-gray-500 mt-2">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-primary">
              <p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p>
              <p className="text-2xl font-bold mt-1 text-primary">{stats.totalBilled.toLocaleString()} UGX</p>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-green-500">
              <p className="text-xs font-bold text-gray-500 uppercase">Collected</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{stats.totalPaid.toLocaleString()} UGX</p>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm border-l-4 border-l-red-500">
              <p className="text-xs font-bold text-gray-500 uppercase">Outstanding</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{stats.totalBalance.toLocaleString()} UGX</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB: INVOICES */}
      {activeTab === "invoices" && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Learner</th>
                  <th className="p-3">Term</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Status</th>
                  <th className="p-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="p-3 text-gray-500">{new Date(inv.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      <button onClick={() => setSelectedHistoryLearnerId(inv.learnerId)} className="font-bold text-gray-800 hover:text-primary hover:underline text-left">
                        {inv.learner.firstName} {inv.learner.lastName} ({inv.learner.admissionNo})
                      </button>
                    </td>
                    <td className="p-3">{inv.term}</td>
                    <td className="p-3 text-right font-semibold">{inv.amount.toLocaleString()} UGX</td>
                    <td className="p-3 text-right">
                      {inv.balance <= 0 ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">PAID</span>
                      ) : (
                        <button onClick={() => handlePaySpecificInvoice(inv.learnerId, inv.id)} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-red-100 transition shadow-sm border border-red-200">
                          OWING: {inv.balance.toLocaleString()}
                        </button>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <form action={deleteInvoiceAction}>
                        <input type="hidden" name="id" value={inv.id} />
                        <button type="submit" className="text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 px-2 py-1 rounded" onClick={(e) => { if(!confirm("Delete this invoice and all its payments?")) e.preventDefault(); }}>Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
                {filteredInvoices.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No invoices found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: PAYMENTS */}
      {activeTab === "payments" && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Learner</th>
                  <th className="p-3">Term</th>
                  <th className="p-3">Method</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredPayments.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-3 text-gray-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      <button onClick={() => setSelectedHistoryLearnerId(p.invoice.learnerId)} className="font-bold text-gray-800 hover:text-primary hover:underline text-left">
                        {p.invoice.learner.firstName} {p.invoice.learner.lastName} ({p.invoice.learner.admissionNo})
                      </button>
                    </td>
                    <td className="p-3">{p.invoice.term}</td>
                    <td className="p-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">{p.method}</span></td>
                    <td className="p-3 text-right font-bold text-green-600">{p.amount.toLocaleString()} UGX</td>
                    <td className="p-3 text-right">
                      <form action={deletePaymentAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <button type="submit" className="text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 px-2 py-1 rounded" onClick={(e) => { if(!confirm("Delete this payment record? The balance will be recalculated.")) e.preventDefault(); }}>Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No payments found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE INVOICE MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-visible">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-xl">
              <h3 className="font-bold text-gray-800">Create Invoice</h3>
              <button onClick={closeModals} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={invAction} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <LearnerSearchInput 
                    learners={learners} 
                    selectedId={invoiceLearnerId} 
                    onSelect={handleSelectLearnerForInvoice} 
                  />
                  <input type="hidden" name="learnerId" value={invoiceLearnerId} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                    <input name="term" placeholder="e.g. Term 1" required className="w-full rounded border p-3 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                    <CurrencyInput name="amount" defaultValue={suggestedAmount} required />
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
                {invState?.success && <p className="text-green-600 font-bold text-sm bg-green-50 p-2 rounded">Invoice Created!</p>}
                <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition">Generate Invoice</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {showPayModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-visible">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-xl">
              <h3 className="font-bold text-gray-800">Record Payment</h3>
              <button onClick={closeModals} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={payAction} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <LearnerSearchInput 
                    learners={learners} 
                    selectedId={selectedLearnerId} 
                    onSelect={handleSelectLearnerForPay} 
                  />
                  <input type="hidden" name="learnerId" value={selectedLearnerId} required />
                </div>

                {selectedLearnerId && learnerInvoices.length === 0 && <p className="text-yellow-700 bg-yellow-50 p-2 text-sm rounded font-semibold">No unpaid invoices. Create one first.</p>}

                {learnerInvoices.length > 0 && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Select Invoice</label>
                      <select required name="invoiceId" value={preSelectedInvoiceId} onChange={(e) => setPreSelectedInvoiceId(e.target.value)} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                        <option value="">-- Select Invoice --</option>
                        {learnerInvoices.map(inv => <option key={inv.id} value={inv.id}>{inv.term} - Bal: {inv.balance.toLocaleString()}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                        <CurrencyInput name="amount" required />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Method</label>
                        <select name="method" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                          <option value="CASH">Cash</option>
                          <option value="MOBILE_MONEY">Mobile Money</option>
                        </select>
                      </div>
                    </div>
                    {payState?.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{payState.error}</p>}
                    {payState?.success && <p className="text-green-600 font-bold text-sm bg-green-50 p-2 rounded">Payment Recorded Successfully!</p>}
                    <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black transition">Save Payment</button>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* LEARNER FINANCIAL HISTORY MODAL */}
      {selectedHistoryLearner && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Financial History</h3>
              <button onClick={() => setSelectedHistoryLearnerId(null)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="flex items-center gap-4 border-b pb-4">
                {selectedHistoryLearner.photoUrl ? (
                  <img src={selectedHistoryLearner.photoUrl} alt="Learner" className="h-16 w-16 rounded-full object-cover border" />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-500">No Photo</div>
                )}
                <div>
                  <h2 className="text-xl font-bold text-primary">{selectedHistoryLearner.name}</h2>
                  <p className="text-sm text-gray-500">{selectedHistoryLearner.admissionNo} • {selectedHistoryLearner.classLevel}</p>
                </div>
              </div>
              <div>
                <h4 className="font-bold text-gray-700 mb-2">Invoice History</h4>
                {selectedHistoryLearner.allInvoices?.length === 0 ? (
                  <p className="text-sm text-gray-500">No invoices found.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedHistoryLearner.allInvoices?.map((inv: any) => (
                      <div key={inv.id} className="border rounded-lg p-3 text-sm">
                        <div className="flex justify-between font-bold mb-1">
                          <span>{inv.term}</span>
                          {inv.balance > 0 ? (
                            <button onClick={() => handlePaySpecificInvoice(selectedHistoryLearner.id, inv.id)} className="text-red-600 bg-red-50 px-2 py-1 rounded hover:bg-red-100 border border-red-200">
                              Pay {inv.balance.toLocaleString()} UGX
                            </button>
                          ) : (
                            <span className="text-green-600">Cleared</span>
                          )}
                        </div>
                        <div className="flex justify-between text-gray-500 text-xs">
                          <span>Billed: {inv.amount.toLocaleString()} UGX</span>
                          <span>Paid: {inv.paid.toLocaleString()} UGX</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}