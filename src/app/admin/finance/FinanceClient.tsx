"use client";

import { useState, useMemo } from "react";
import { useFormState } from "react-dom";
import Link from "next/link";
import CurrencyInput from "@/components/admin/CurrencyInput";
import LearnerSearchInput from "@/components/admin/LearnerSearchInput";
import ConfirmationModal from "@/components/admin/ConfirmationModal";
import ReceiptModal from "@/components/admin/ReceiptModal";
import InvoiceModal from "@/components/admin/InvoiceModal";
import PrintListModal from "@/components/admin/PrintListModal";
import BulkInvoiceModal from "@/components/admin/BulkInvoiceModal"; // IMPORTED
import { 
  createAdminInvoiceAction, 
  recordAdminPaymentAction, 
  deletePaymentAction, 
  deleteInvoiceAction 
} from "./actions";

export default function FinanceClient({ 
  isAdmin, learners, years, terms, currentTermId, feeStructures, allInvoices, allPayments, stats, learnerHistoryMap, logoPath = "/logo.png", motto = "", schoolName = "School", location = "", phone = "", email = ""
}: { 
  isAdmin: boolean, learners: any[], years: any[], terms: any[], currentTermId: string | null, feeStructures: any[], allInvoices: any[], allPayments: any[], stats: any, learnerHistoryMap: Record<string, any>, logoPath?: string, motto?: string, schoolName?: string, location?: string, phone?: string, email?: string
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  const [search, setSearch] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterSex, setFilterSex] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState<"all" | "paid" | "partial" | "unpaid">("all");

  const [showPayModal, setShowPayModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedHistoryLearnerId, setSelectedHistoryLearnerId] = useState<string | null>(null);
  
  const [deleteTarget, setDeleteTarget] = useState<{ id: string, type: "payment" | "invoice" } | null>(null);

  const [invState, invAction] = useFormState(createAdminInvoiceAction, { error: null, success: false });
  const [payState, payAction] = useFormState(recordAdminPaymentAction, { error: null, success: false });

  const currentAcademicYearId = years.find((year) => year.isCurrent)?.id || "";
  const initialInvoiceTerm = terms.find((term) => term.id === currentTermId && term.academicYearId === currentAcademicYearId) ?? terms.find((term) => term.academicYearId === currentAcademicYearId && term.status === "ACTIVE") ?? terms.filter((term) => term.academicYearId === currentAcademicYearId).sort((a, b) => a.termNumber - b.termNumber)[0];
  const [invoiceLearnerId, setInvoiceLearnerId] = useState("");
  const [invoiceYearId, setInvoiceYearId] = useState(currentAcademicYearId);
  const [invoiceTerm, setInvoiceTerm] = useState(initialInvoiceTerm?.name || "");
  const [suggestedAmount, setSuggestedAmount] = useState("");
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  const [preSelectedInvoiceId, setPreSelectedInvoiceId] = useState("");

  const availableInvoiceTerms = terms.filter((term) => term.academicYearId === invoiceYearId).sort((a, b) => a.termNumber - b.termNumber);
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  const refreshSuggestedAmount = (learnerId: string, term: string, yearId: string) => {
    const learner = learners.find((item) => item.id === learnerId);
    if (!learner || !term.trim() || !yearId) {
      setSuggestedAmount("");
      return;
    }
    const boarding = learner.boardingStatus || "DAY";
    const matchingFees = feeStructures.filter((fee) =>
      fee.classLevel === learner.classLevel &&
      fee.term.trim().toLowerCase() === term.trim().toLowerCase() &&
      (fee.academicYearId === yearId || fee.academicYearId === null)
    );
    const fee =
      matchingFees.find((item) => item.academicYearId === yearId && item.boardingStatus === boarding) ??
      matchingFees.find((item) => item.academicYearId === null && item.boardingStatus === boarding) ??
      matchingFees.find((item) => item.academicYearId === yearId && item.boardingStatus === "ALL") ??
      matchingFees.find((item) => item.academicYearId === null && item.boardingStatus === "ALL");
    setSuggestedAmount(fee ? fee.amount.toString() : "");
  };

  const handleSelectLearnerForInvoice = (id: string) => {
    setInvoiceLearnerId(id);
    refreshSuggestedAmount(id, invoiceTerm, invoiceYearId);
  };

  const handleSelectLearnerForPay = (id: string) => {
    setSelectedLearnerId(id);
    setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === id && inv.balance > 0));
  };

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
    setInvoiceLearnerId(""); setInvoiceYearId(currentAcademicYearId); setInvoiceTerm(initialInvoiceTerm?.name || ""); setSelectedLearnerId(""); setSuggestedAmount(""); setLearnerInvoices([]); setPreSelectedInvoiceId("");
  };

  const filteredInvoices = useMemo(() => {
    let result = allInvoices;
    if (invoiceStatus === "paid") result = result.filter(inv => inv.balance <= 0);
    if (invoiceStatus === "partial") result = result.filter(inv => inv.paid > 0 && inv.balance > 0);
    if (invoiceStatus === "unpaid") result = result.filter(inv => inv.paid === 0 && inv.balance > 0);
    
    if (filterYear) result = result.filter(inv => inv.academicYear?.name === filterYear);
    if (filterClass) result = result.filter(inv => inv.learner.classLevel === filterClass);
    if (filterSex) result = result.filter(inv => inv.learner.sex === filterSex);
    
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter(inv => 
        inv.learner.firstName.toLowerCase().includes(lower) || 
        inv.learner.lastName.toLowerCase().includes(lower) ||
        inv.learner.admissionNo.toLowerCase().includes(lower) ||
        inv.term.toLowerCase().includes(lower)
      );
    }
    return result;
  }, [allInvoices, search, filterYear, filterClass, filterSex, invoiceStatus]);

  const filteredPayments = useMemo(() => {
    let result = allPayments;
    if (filterYear) result = result.filter(p => p.invoice.academicYear?.name === filterYear);
    if (filterClass) result = result.filter(p => p.invoice.learner.classLevel === filterClass);
    if (filterSex) result = result.filter(p => p.invoice.learner.sex === filterSex);
    
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter(p => 
        p.invoice.learner.firstName.toLowerCase().includes(lower) || 
        p.invoice.learner.lastName.toLowerCase().includes(lower) ||
        p.invoice.learner.admissionNo.toLowerCase().includes(lower) ||
        p.invoice.term.toLowerCase().includes(lower)
      );
    }
    return result;
  }, [allPayments, search, filterYear, filterClass, filterSex]);

  const selectedHistoryLearner = selectedHistoryLearnerId ? learnerHistoryMap[selectedHistoryLearnerId] : null;
  const percentCollected = stats.totalBilled > 0 ? Math.min(100, Math.round((stats.totalPaid / stats.totalBilled) * 100)) : 0;

  const printData = activeTab === "invoices" 
    ? filteredInvoices.map(inv => ({...inv.learner, billed: inv.amount, paid: inv.paid, balance: inv.balance, sex: inv.learner.sex || "-", name: `${inv.learner.firstName} ${inv.learner.lastName}`}))
    : filteredPayments.map(p => ({...p.invoice.learner, billed: p.amount, paid: p.amount, balance: 0, sex: p.invoice.learner.sex || "-", name: `${p.invoice.learner.firstName} ${p.invoice.learner.lastName}`}));

  return (
    <div className="min-w-0 w-full space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{isAdmin ? "Admin Finance" : "Bursar Finance"}</h1>
          <p className="text-sm text-gray-500">Monitor transactions and manage fees.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <>
            <Link href="/admin/finance/settings" className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition">Settings</Link>
            <Link href="/admin/finance/schedules" className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs sm:text-sm font-bold text-indigo-700 hover:bg-indigo-100 shadow-sm transition">Term Schedule</Link>
          </>}
          
          {/* BULK INVOICE BUTTON */}
          <BulkInvoiceModal terms={terms} classes={classes} />

          <button onClick={() => setShowPayModal(true)} className="rounded-md bg-primary px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-primary-dark shadow-sm transition">
            + Payment
          </button>
          <button onClick={() => setShowInvoiceModal(true)} className="rounded-md bg-gray-900 px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-black shadow-sm transition">
            + Invoice
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b overflow-x-auto">
        {["overview", "invoices", "payments"].map(tab => (
          <button key={tab} onClick={() => { setActiveTab(tab); setSearch(""); setIsFilterOpen(false); }} className={`px-4 py-2 text-sm font-bold border-b-2 whitespace-nowrap transition ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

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

      {activeTab !== "overview" && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2 w-full sm:w-auto">
              <button onClick={() => setIsFilterOpen(!isFilterOpen)} className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-bold transition ${isFilterOpen ? 'bg-primary/10 border-primary text-primary' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                Filter & Search
              </button>
            </div>
            
            <div className="flex gap-2 w-full sm:w-auto">
              {activeTab === "invoices" && (
                <div className="flex bg-gray-100 rounded-md p-1 overflow-x-auto w-full sm:w-auto">
                  {(["all", "paid", "partial", "unpaid"] as const).map(s => (
                    <button key={s} onClick={() => setInvoiceStatus(s)} className={`px-3 py-1.5 text-xs font-bold rounded whitespace-nowrap capitalize transition ${invoiceStatus === s ? 'bg-white shadow text-primary' : 'text-gray-500 hover:text-gray-700'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <PrintListModal data={printData} year={filterYear || "All"} title={`${activeTab} List`} logoPath={logoPath} motto={motto} schoolName={schoolName} />
            </div>
          </div>

          {isFilterOpen && (
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm grid gap-4 sm:grid-cols-4 animate-in slide-in-from-top-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-600 mb-1">Search</label>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, adm no, term..." className="w-full rounded border p-2 text-sm focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Year</label>
                <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="w-full rounded border p-2 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">All Years</option>
                  {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Class</label>
                <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="w-full rounded border p-2 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">All Classes</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-4 flex justify-between items-center pt-2 border-t mt-2">
                <div className="w-1/2 sm:w-1/4">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Sex</label>
                  <select value={filterSex} onChange={(e) => setFilterSex(e.target.value)} className="w-full rounded border p-2 text-sm focus:ring-2 focus:ring-primary">
                    <option value="">All</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <button onClick={() => { setSearch(""); setFilterYear(""); setFilterClass(""); setFilterSex(""); setIsFilterOpen(false); }} className="text-sm font-bold text-red-500 hover:underline mt-4 sm:mt-0">
                  Clear Filters
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3 md:hidden">
            {activeTab === "invoices" && filteredInvoices.map((inv) => (
              <article key={inv.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{inv.learner.firstName} {inv.learner.lastName}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{inv.learner.admissionNo} · {inv.learner.classLevel}</p>
                  </div>
                  <span className={inv.balance <= 0 ? "shrink-0 rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-700" : "shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700"}>
                    {inv.balance <= 0 ? "PAID" : "OWING"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-2.5 text-xs">
                  <div><p className="text-gray-500">Term · Date</p><p className="mt-0.5 font-semibold text-gray-800">{inv.term} · {new Date(inv.createdAt).toLocaleDateString()}</p></div>
                  <div className="text-right"><p className="text-gray-500">Invoice amount</p><p className="mt-0.5 font-bold text-gray-900">{inv.amount.toLocaleString()} UGX</p></div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  {inv.balance > 0 ? <button onClick={() => handlePaySpecificInvoice(inv.learnerId, inv.id)} className="min-h-9 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-800">Balance: {inv.balance.toLocaleString()} · Record payment</button> : <span className="text-xs font-medium text-green-700">Balance cleared</span>}
                  <div className="flex shrink-0 items-center gap-3"><InvoiceModal invoice={inv} buttonStyle="icon" logoPath={logoPath} schoolName={schoolName} motto={motto} location={location} phone={phone} email={email} />{isAdmin && <button onClick={() => setDeleteTarget({ id: inv.id, type: "invoice" })} className="min-h-9 px-2 text-xs font-bold text-red-600">Delete</button>}</div>
                </div>
              </article>
            ))}
            {activeTab === "payments" && filteredPayments.map((p) => (
              <article key={p.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{p.invoice.learner.firstName} {p.invoice.learner.lastName}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{p.invoice.learner.admissionNo} · {p.invoice.learner.classLevel}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-green-700">{p.amount.toLocaleString()} UGX</p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs">
                  <span className="text-gray-600">{p.invoice.term} · {new Date(p.createdAt).toLocaleDateString()}</span>
                  <span className="rounded-full bg-white px-2 py-1 font-semibold text-gray-700">{p.method}</span>
                </div>
                <div className="mt-2 flex items-center justify-end gap-3"><ReceiptModal paymentId={p.id} buttonStyle="icon" logoPath={logoPath} />{isAdmin && <button onClick={() => setDeleteTarget({ id: p.id, type: "payment" })} className="min-h-9 px-2 text-xs font-bold text-red-600">Delete</button>}</div>
              </article>
            ))}
            {activeTab === "invoices" && filteredInvoices.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">No invoices found.</p>}
            {activeTab === "payments" && filteredPayments.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">No payments found.</p>}
          </div>
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              {activeTab === "invoices" && (
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Learner</th>
                      <th className="p-3">Term</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-right">Status</th>
                      <th className="p-3 text-center">Invoice</th>
                      {isAdmin && <th className="p-3 text-right">Delete</th>}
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
                        <td className="p-3 text-center">
                          <InvoiceModal invoice={inv} buttonStyle="icon" logoPath={logoPath} schoolName={schoolName} motto={motto} location={location} phone={phone} email={email} />
                        </td>
                        {isAdmin && <td className="p-3 text-right">
                          <button onClick={() => setDeleteTarget({ id: inv.id, type: "invoice" })} className="text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 px-2 py-1 rounded">Delete</button>
                        </td>}
                      </tr>
                    ))}
                    {filteredInvoices.length === 0 && <tr><td colSpan={isAdmin ? 7 : 6} className="p-6 text-center text-gray-500">No invoices found.</td></tr>}
                  </tbody>
                </table>
              )}

              {activeTab === "payments" && (
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Learner</th>
                      <th className="p-3">Term</th>
                      <th className="p-3">Method</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-center">Receipt</th>
                      {isAdmin && <th className="p-3 text-right">Delete</th>}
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
                        <td className="p-3 text-center">
                          <ReceiptModal paymentId={p.id} buttonStyle="icon" logoPath={logoPath} />
                        </td>
                        {isAdmin && <td className="p-3 text-right">
                          <button onClick={() => setDeleteTarget({ id: p.id, type: "payment" })} className="text-red-500 hover:text-red-700 font-bold text-xs bg-red-50 px-2 py-1 rounded">Delete</button>
                        </td>}
                      </tr>
                    ))}
                    {filteredPayments.length === 0 && <tr><td colSpan={isAdmin ? 7 : 6} className="p-6 text-center text-gray-500">No payments found.</td></tr>}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmationModal
          isOpen={!!deleteTarget}
          title={deleteTarget.type === "invoice" ? "Delete Invoice?" : "Delete Payment?"}
          message={deleteTarget.type === "invoice" ? "This will permanently delete the invoice and all associated payments. The learner's balance will be affected." : "This will permanently delete this payment record. The learner's balance will be recalculated automatically."}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const formData = new FormData();
            formData.append("id", deleteTarget.id);
            if (deleteTarget.type === "invoice") {
              await deleteInvoiceAction(formData);
            } else {
              await deletePaymentAction(formData);
            }
            setDeleteTarget(null);
          }}
        />
      )}

      {/* CREATE INVOICE MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b bg-gray-50 p-4">
              <h3 className="font-bold text-gray-800">Create Invoice</h3>
              <button onClick={closeModals} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
              <form action={invAction} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <LearnerSearchInput learners={learners} selectedId={invoiceLearnerId} onSelect={handleSelectLearnerForInvoice} />
                  <input type="hidden" name="learnerId" value={invoiceLearnerId} required />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                    <select name="term" value={invoiceTerm} onChange={(event) => { const nextTerm = event.target.value; setInvoiceTerm(nextTerm); refreshSuggestedAmount(invoiceLearnerId, nextTerm, invoiceYearId); }} required className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">-- Select Term --</option>
                      {availableInvoiceTerms.map((term) => <option key={term.id} value={term.name}>{term.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                    <CurrencyInput name="amount" defaultValue={suggestedAmount} required />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Year</label>
                  <select name="yearId" required value={invoiceYearId} onChange={(event) => { const nextYearId = event.target.value; const nextTerms = terms.filter((term) => term.academicYearId === nextYearId).sort((a, b) => a.termNumber - b.termNumber); const nextTerm = nextTerms.find((term) => term.status === "ACTIVE") ?? nextTerms[0]; setInvoiceYearId(nextYearId); setInvoiceTerm(nextTerm?.name || ""); refreshSuggestedAmount(invoiceLearnerId, nextTerm?.name || "", nextYearId); }} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                    <option value="">-- Select Academic Year --</option>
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
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b bg-gray-50 p-4">
              <h3 className="font-bold text-gray-800">Record Payment</h3>
              <button onClick={closeModals} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
              <form action={payAction} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <LearnerSearchInput learners={learners} selectedId={selectedLearnerId} onSelect={handleSelectLearnerForPay} />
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
              <button onClick={() => setSelectedHistoryLearnerId(null)} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div className="flex flex-wrap items-center gap-3 border-b pb-4 sm:gap-4">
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