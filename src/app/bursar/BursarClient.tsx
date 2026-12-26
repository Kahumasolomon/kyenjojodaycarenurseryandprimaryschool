"use client";

import { useState, useMemo, useEffect } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useFormState } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { createInvoiceAction, recordPaymentAction } from "./actions";
import ReceiptModal from "@/components/admin/ReceiptModal";
import InvoiceModal from "@/components/admin/InvoiceModal";
import PrintListModal from "@/components/admin/PrintListModal";

export default function BursarClient({ 
  user, learners, years, terms, currentTermId, currentYear, currentClass, currentSex, classes, stats, allInvoices, feeStructures, transactions, classPerformance, learnerHistoryMap, notificationBell, motto = "", logoPath = "/logo.png", schoolName = "School", location = "", phone = "", email = ""
}: { 
  motto?: string, logoPath?: string, schoolName?: string, location?: string, phone?: string, email?: string, user: any, learners: any[], years: any[], terms: any[], currentTermId: string | null, currentYear: string, currentClass: string, currentSex: string, classes: string[], stats: any, allInvoices: any[], feeStructures: any[], transactions: any[], classPerformance: Record<string, { billed: number, paid: number, balance: number }>, learnerHistoryMap: Record<string, any>, notificationBell: ReactNode 
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [activeTab, setActiveTab] = useState("overview");
  const [viewMode, setViewMode] = useState<"all" | "paid" | "owing" | "billed">("all");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  const [showPayModal, setShowPayModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedHistoryLearnerId, setSelectedHistoryLearnerId] = useState<string | null>(null);

  const [globalSearch, setGlobalSearch] = useState("");

  const [payState, payAction] = useFormState(recordPaymentAction, { error: null, success: false });
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  const [paySearch, setPaySearch] = useState("");
  const [preSelectedInvoiceId, setPreSelectedInvoiceId] = useState("");

  const [invState, invAction] = useFormState(createInvoiceAction, { error: null, success: false });
  const defaultInvoiceYearId = years.find((year) => year.name === currentYear)?.id || years.find((year) => year.isCurrent)?.id || "";
  const defaultInvoiceTerms = terms.filter((term) => term.academicYearId === defaultInvoiceYearId).sort((a, b) => a.termNumber - b.termNumber);
  const defaultInvoiceTerm = defaultInvoiceTerms.find((term) => term.id === currentTermId) ?? defaultInvoiceTerms.find((term) => term.status === "ACTIVE") ?? defaultInvoiceTerms[0];
  const [invoiceLearnerId, setInvoiceLearnerId] = useState("");
  const [invoiceYearId, setInvoiceYearId] = useState(defaultInvoiceYearId);
  const [invoiceTerm, setInvoiceTerm] = useState(defaultInvoiceTerm?.name || "");
  const [suggestedAmount, setSuggestedAmount] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const availableInvoiceTerms = terms.filter((term) => term.academicYearId === invoiceYearId).sort((a, b) => a.termNumber - b.termNumber);

  const handleFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/bursar?${params.toString()}`);
  };

  const handleBack = () => {
    setGlobalSearch("");
    setViewMode("all");
    setIsFilterOpen(false);
    setActiveTab("overview");
  };

  const handleSmartAction = (learnerId: string) => {
    const learner = learners.find(l => l.id === learnerId);
    if (!learner) return;

    if (learner.billed === 0) {
      setInvoiceLearnerId(learner.id);
      setInvSearch(learner.name);
      const learnerBoarding = learner.boardingStatus || "DAY";
      const fee = feeStructures.find(f => 
        f.classLevel === learner.classLevel && f.term.trim().toLowerCase() === invoiceTerm.trim().toLowerCase() &&
        (f.academicYearId === invoiceYearId || f.academicYearId === null) &&
        (f.boardingStatus === learnerBoarding || f.boardingStatus === "ALL")
      );
      setSuggestedAmount(fee ? fee.amount.toString() : "");
      setShowInvoiceModal(true);
    } else if (learner.balance > 0) {
      setSelectedLearnerId(learner.id);
      setPaySearch(learner.name);
      setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === learner.id && inv.balance > 0));
      setShowPayModal(true);
    } else {
      setSelectedHistoryLearnerId(learner.id);
    }
  };

  const handlePaySpecificInvoice = (learnerId: string, invoiceId: string) => {
    const learner = learners.find(l => l.id === learnerId);
    if (!learner) return;

    setSelectedLearnerId(learner.id);
    setPaySearch(learner.name);
    setLearnerInvoices(allInvoices.filter(inv => inv.learnerId === learner.id && inv.balance > 0));
    setPreSelectedInvoiceId(invoiceId);
    setSelectedHistoryLearnerId(null);
    setShowPayModal(true);
  };

  const filteredTransactions = useMemo(() => {
    if (!globalSearch) return transactions;
    const lower = globalSearch.toLowerCase();
    return transactions.filter(t => 
      t.learnerName.toLowerCase().includes(lower) || 
      t.admissionNo.toLowerCase().includes(lower) ||
      t.method.toLowerCase().includes(lower) ||
      new Date(t.date).toLocaleDateString().includes(lower) ||
      t.amount.toString().includes(lower)
    );
  }, [transactions, globalSearch]);

  const filteredInvoices = useMemo(() => {
    let invoices = allInvoices;
    if (viewMode === "paid") invoices = invoices.filter(inv => inv.balance <= 0);
    else if (viewMode === "owing") invoices = invoices.filter(inv => inv.balance > 0);
    
    if (!globalSearch) return invoices;
    const lower = globalSearch.toLowerCase();
    return invoices.filter(inv => 
      inv.learner.firstName.toLowerCase().includes(lower) || 
      inv.learner.lastName.toLowerCase().includes(lower) ||
      inv.learner.admissionNo.toLowerCase().includes(lower) ||
      inv.term.toLowerCase().includes(lower) ||
      inv.amount.toString().includes(lower)
    );
  }, [allInvoices, globalSearch, viewMode]);

  const filteredDebtors = useMemo(() => {
    let debtors = learners.filter(l => l.balance > 0);
    if (!globalSearch) return debtors;
    const lower = globalSearch.toLowerCase();
    return debtors.filter(l => 
      l.name.toLowerCase().includes(lower) || 
      l.admissionNo.toLowerCase().includes(lower) ||
      l.classLevel.toLowerCase().includes(lower) ||
      l.parentName.toLowerCase().includes(lower)
    );
  }, [learners, globalSearch]);

  const filteredPayLearners = learners.filter(l => 
    l.name.toLowerCase().includes(paySearch.toLowerCase()) || 
    l.admissionNo.toLowerCase().includes(paySearch.toLowerCase())
  ).slice(0, 10);

  const filteredInvLearners = learners.filter(l => 
    l.name.toLowerCase().includes(invSearch.toLowerCase()) || 
    l.admissionNo.toLowerCase().includes(invSearch.toLowerCase())
  ).slice(0, 10);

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
      const learnerBoarding = learner.boardingStatus || "DAY";
      const fee = feeStructures.find(f => 
        f.classLevel === learner.classLevel && f.term.trim().toLowerCase() === invoiceTerm.trim().toLowerCase() &&
        (f.academicYearId === invoiceYearId || f.academicYearId === null) &&
        (f.boardingStatus === learnerBoarding || f.boardingStatus === "ALL")
      );
      if (fee) setSuggestedAmount(fee.amount.toString());
      else setSuggestedAmount("");
    }
  };

  const handleCloseModals = () => {
    setShowPayModal(false);
    setShowInvoiceModal(false);
    setPaySearch(""); setInvSearch(""); setSelectedLearnerId(""); setInvoiceLearnerId(""); setInvoiceYearId(defaultInvoiceYearId); setInvoiceTerm(defaultInvoiceTerm?.name || ""); setLearnerInvoices([]); setPreSelectedInvoiceId("");
  };

  const navItems = [
    { id: "overview", label: "Dashboard Overview" },
    { id: "invoices", label: "Invoices" },
    { id: "transactions", label: "Payment Ledger" },
    { id: "debtors", label: "Debtors (Owing)" },
  ];

  const selectedHistoryLearner = selectedHistoryLearnerId ? learnerHistoryMap[selectedHistoryLearnerId] : null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row relative">
      <div className="md:hidden flex justify-between items-center border-b border-slate-200 bg-white p-3 text-slate-900 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="School Logo" className="h-8 w-auto object-contain" />
          <span className="min-w-0"><span className="block font-bold text-sm">Finance Portal</span><span className="block text-[10px] text-slate-500">{motto}</span></span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label={isMobileMenuOpen ? "Close finance menu" : "Open finance menu"} aria-expanded={isMobileMenuOpen} aria-controls="bursar-mobile-menu" className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-950/40" onClick={() => setIsMobileMenuOpen(false)}>
          <div id="bursar-mobile-menu" role="dialog" aria-modal="true" aria-label="Finance navigation" className="flex h-full w-[min(18rem,86vw)] flex-col border-r border-slate-200 bg-white p-4 text-slate-900 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="font-bold text-sm">Menu</span>
              <button onClick={() => setIsMobileMenuOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-xl text-2xl text-slate-500 hover:bg-slate-100">&times;</button>
            </div>
            <div className="flex-1 space-y-2">
              <Link href="/messages" onClick={() => setIsMobileMenuOpen(false)} className="flex min-h-11 w-full items-center rounded-lg bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-800 hover:bg-indigo-100">Messages</Link>
              {navItems.map(item => (
                <button key={item.id} onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); setGlobalSearch(""); setViewMode("all"); }} aria-current={activeTab === item.id ? "page" : undefined} className={`min-h-11 w-full rounded-lg px-4 py-3 text-left text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-indigo-500 ${activeTab === item.id ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
                  {item.label}
                </button>
              ))}
            </div>
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 text-xs text-slate-500">Logged in as:</div>
              <div className="text-sm font-bold mb-3">{user.name}</div>
              <form action="/api/logout" method="post">
                <button type="submit" className="min-h-10 w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50">Sign Out</button>
              </form>
            </div>
          </div>
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-900 md:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <img src="/logo.png" alt="School Logo" className="h-10 w-auto object-contain" />
          <div>
            <h1 className="font-bold text-sm">Finance Portal</h1>
            <p className="text-[10px] text-slate-500">Bursar · {motto}</p>
          </div>
        </div>
        <div className="flex-1 space-y-2 p-4">
          {navItems.map(item => (
            <button key={item.id} onClick={() => { setActiveTab(item.id); setGlobalSearch(""); setViewMode("all"); }} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === item.id ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="border-t border-slate-100 p-4">
          <div className="mb-2 text-xs text-slate-500">Logged in as:</div>
          <div className="text-sm font-bold mb-3">{user.name}</div>
          <form action="/api/logout" method="post">
            <button type="submit" className="min-h-10 w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50">Sign Out</button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
          <div className="flex items-center gap-4">
            {activeTab !== "overview" && (
              <button onClick={handleBack} className="p-2 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 transition">
                <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              </button>
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Finance Management</h1>
              <p className="text-sm text-gray-500 hidden sm:block">Manage fees, invoices, and transactions.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="flex items-center gap-2">{notificationBell}<Link href="/messages" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">Messages</Link></div>
            <button onClick={() => setShowInvoiceModal(true)} className="flex-1 lg:flex-none rounded-md border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition">
              + Invoice
            </button>
            <button onClick={() => setShowPayModal(true)} className="flex-1 lg:flex-none rounded-md bg-primary px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-primary-dark shadow-sm transition">
              + Record Payment
            </button>
          </div>
        </div>

        {activeTab !== "overview" && (
          <div className="mb-6 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <button type="button" onClick={() => setIsFilterOpen(!isFilterOpen)} aria-expanded={isFilterOpen} className="flex min-h-12 w-full items-center justify-between gap-3 bg-gray-50 p-3 text-left transition hover:bg-gray-100 sm:p-4">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                Filter & Search
              </div>
              <svg className={`w-5 h-5 text-gray-500 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>

            {isFilterOpen && (
              <div className="space-y-4 border-t bg-white p-3 animate-in slide-in-from-top-2 sm:p-4">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                  <input type="text" placeholder="Search by name, amount, date, term..." value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-4 text-sm transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={currentYear} onChange={(e) => handleFilter("year", e.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-gray-50 p-2 text-sm font-semibold">
                    <option value="">All Years</option>
                    {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
                  </select>
                  <select value={currentClass} onChange={(e) => handleFilter("class", e.target.value)} className="w-full rounded-lg border-gray-300 bg-gray-50 p-2 text-sm font-semibold">
                    <option value="">All Classes</option>
                    {classes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={currentSex} onChange={(e) => handleFilter("sex", e.target.value)} className="w-full rounded-lg border-gray-300 bg-gray-50 p-2 text-sm font-semibold">
                    <option value="">All Genders</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div className="flex justify-end pt-2">
                  <button onClick={() => setIsFilterOpen(false)} className="text-sm font-bold text-primary hover:underline">Close Filters</button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button type="button" onClick={() => { setActiveTab("invoices"); setViewMode("billed"); }} className="min-w-0 w-full cursor-pointer rounded-xl border border-l-4 border-l-primary bg-white p-3 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:p-5">
                <p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p>
                <p className="mt-1 break-words text-xl font-bold leading-tight tabular-nums text-primary sm:text-2xl">{stats.totalBilled.toLocaleString()} UGX</p>
                <p className="text-[10px] text-gray-400 mt-2">Click to view all bills</p>
              </button>
              <button type="button" onClick={() => { setActiveTab("invoices"); setViewMode("paid"); }} className="min-w-0 w-full cursor-pointer rounded-xl border border-l-4 border-l-green-500 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:p-5">
                <p className="text-xs font-bold text-gray-500 uppercase">Collected</p>
                <p className="mt-1 break-words text-xl font-bold leading-tight tabular-nums text-green-600 sm:text-2xl">{stats.totalPaid.toLocaleString()} UGX</p>
                <p className="text-[10px] text-gray-400 mt-2">Click to view cleared learners</p>
              </button>
              <button type="button" onClick={() => { setActiveTab("debtors"); setViewMode("all"); }} className="min-w-0 w-full cursor-pointer rounded-xl border border-l-4 border-l-red-500 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:p-5">
                <p className="text-xs font-bold text-gray-500 uppercase">Outstanding</p>
                <p className="mt-1 break-words text-xl font-bold leading-tight tabular-nums text-red-600 sm:text-2xl">{stats.totalBalance.toLocaleString()} UGX</p>
                <p className="text-[10px] text-gray-400 mt-2">Click to view debtors</p>
              </button>
              <button type="button" onClick={() => { setActiveTab("debtors"); setViewMode("all"); }} className="min-w-0 w-full cursor-pointer rounded-xl border border-l-4 border-l-orange-500 bg-white p-3 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:p-5">
                <p className="text-xs font-bold text-gray-500 uppercase">Debtors</p>
                <p className="mt-1 break-words text-xl font-bold leading-tight tabular-nums text-orange-500 sm:text-2xl">{stats.defaultersCount} Learners</p>
                <p className="text-[10px] text-gray-400 mt-2">Click to view list</p>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Fee Collection by Class</h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
                {Object.entries(classPerformance).map(([className, data]) => {
                  const typedData = data as { billed: number, paid: number, balance: number };
                  const percent = typedData.billed > 0 ? Math.min(100, Math.round((typedData.paid / typedData.billed) * 100)) : 0;
                  
                  return (
                    <div key={className} className="min-w-0 rounded-lg border p-3">
                      <div className="flex min-w-0 items-start justify-between gap-2 text-xs mb-1">
                        <span className="min-w-0 break-words font-bold text-gray-700">{className}</span>
                        <span className={`font-semibold ${percent === 100 ? 'text-green-600' : 'text-orange-500'}`}>{percent}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden mb-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: `${percent}%` }}></div>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-[10px] tabular-nums text-gray-500">
                        <span>P: {typedData.paid.toLocaleString()}</span>
                        <span>B: {typedData.balance.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "invoices" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <div className="p-3 border-b bg-gray-50 flex justify-between items-center">
               <span className="font-bold text-sm px-2">
                 {viewMode === "paid" ? "Cleared Learners" : viewMode === "owing" ? "Owing Invoices" : "All Invoices"}
               </span>
               <div className="flex gap-2">
                 {viewMode !== "all" && (
                   <button onClick={() => setViewMode("all")} className="text-xs font-bold text-primary hover:underline px-2">Show All</button>
                 )}
                 <PrintListModal data={filteredInvoices.map(inv => ({...inv.learner, billed: inv.amount, paid: inv.amount - inv.balance, balance: inv.balance, sex: inv.learner.sex || "N/A", name: `${inv.learner.firstName} ${inv.learner.lastName}`}))} year={currentYear || "All"} title="Invoices List" motto={motto} schoolName={schoolName} logoPath={logoPath} />
               </div>
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {filteredInvoices.map(inv => (
                <article key={inv.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <button onClick={() => setSelectedHistoryLearnerId(inv.learnerId)} className="min-w-0 text-left">
                      <p className="truncate font-bold text-gray-900">{inv.learner.firstName} {inv.learner.lastName}</p>
                      <p className="text-xs text-gray-500">{inv.learner.admissionNo} · {inv.learner.classLevel}</p>
                    </button>
                    {inv.balance <= 0 ? <span className="shrink-0 rounded bg-green-100 px-2 py-1 text-xs font-bold text-green-700">PAID</span> : <span className="shrink-0 rounded bg-red-50 px-2 py-1 text-xs font-bold text-red-600">OWING</span>}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <div><p className="text-xs text-gray-500">{inv.term}</p><p className="font-bold text-gray-900">{inv.amount.toLocaleString()} UGX</p>{inv.balance > 0 && <p className="text-xs font-semibold text-red-600">Balance: {inv.balance.toLocaleString()} UGX</p>}</div>
                    <div className="flex shrink-0 items-center gap-2">{inv.balance > 0 && <button onClick={() => handlePaySpecificInvoice(inv.learnerId, inv.id)} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">Record payment</button>}<InvoiceModal invoice={inv} buttonStyle="icon" logoPath={logoPath} schoolName={schoolName} motto={motto} location={location} phone={phone} email={email} /></div>
                  </div>
                </article>
              ))}
              {filteredInvoices.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No invoices found.</p>}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="p-3">Learner</th>
                    <th className="p-3">Term</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-right">Status</th>
                    <th className="p-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredInvoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <button onClick={() => setSelectedHistoryLearnerId(inv.learnerId)} className="flex items-center gap-2 hover:underline text-left">
                          {inv.learner.photoUrl ? (
                            <img src={inv.learner.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200" />
                          )}
                          <div>
                            <p className="font-bold text-gray-800">{inv.learner.firstName} {inv.learner.lastName}</p>
                            <p className="text-xs text-gray-500">{inv.learner.admissionNo}</p>
                          </div>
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
                        <InvoiceModal invoice={inv} buttonStyle="icon" logoPath={logoPath} schoolName={schoolName} motto={motto} location={location} phone={phone} email={email} />
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No invoices found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <div className="p-3 border-b bg-gray-50 flex justify-end">
              <PrintListModal data={filteredTransactions.map(t => ({ admissionNo: t.admissionNo, name: t.learnerName, classLevel: t.term, sex: "-", billed: t.amount, paid: t.amount, balance: 0 }))} year={currentYear || "All"} title="Payment Ledger" motto={motto} schoolName={schoolName} logoPath={logoPath} />
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {filteredTransactions.map(t => (
                <article key={t.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <button onClick={() => { const learner = learners.find(l => l.admissionNo === t.admissionNo); if (learner) setSelectedHistoryLearnerId(learner.id); }} className="min-w-0 text-left">
                      <p className="truncate font-bold text-gray-900">{t.learnerName}</p><p className="text-xs text-gray-500">{t.admissionNo}</p>
                    </button>
                    <p className="shrink-0 font-bold text-green-700">{t.amount.toLocaleString()} UGX</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <div><p className="text-xs text-gray-500">{new Date(t.date).toLocaleDateString()}</p><span className="mt-1 inline-flex rounded bg-gray-100 px-2 py-1 text-xs font-bold text-gray-700">{t.method}</span></div>
                    <ReceiptModal paymentId={t.id} buttonStyle="icon" logoPath={logoPath} />
                  </div>
                </article>
              ))}
              {filteredTransactions.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No transactions found.</p>}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm whitespace-nowrap">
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
                  {filteredTransactions.map(t => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="p-3 text-gray-500">{new Date(t.date).toLocaleDateString()}</td>
                      <td className="p-3">
                        <button onClick={() => {
                          const learner = learners.find(l => l.admissionNo === t.admissionNo);
                          if (learner) setSelectedHistoryLearnerId(learner.id);
                        }} className="flex items-center gap-2 hover:underline text-left">
                          {t.photoUrl ? (
                            <img src={t.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200" />
                          )}
                          <div>
                            <p className="font-bold text-gray-800">{t.learnerName}</p>
                            <p className="text-xs text-gray-500">{t.admissionNo}</p>
                          </div>
                        </button>
                      </td>
                      <td className="p-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">{t.method}</span></td>
                      <td className="p-3 text-right font-bold text-green-600">{t.amount.toLocaleString()} UGX</td>
                      <td className="p-3 text-right"><ReceiptModal paymentId={t.id} buttonStyle="icon" logoPath={logoPath} /></td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No transactions found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "debtors" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in">
            <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="font-bold text-red-600">Outstanding Balances ({filteredDebtors.length})</h2>
              <PrintListModal data={filteredDebtors} year={currentYear || "All"} title={`${currentClass || "All Classes"} ${currentSex ? currentSex : "Students"} Debtors`} motto={motto} schoolName={schoolName} logoPath={logoPath} />
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {filteredDebtors.map(l => (
                <article key={l.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <button onClick={() => handleSmartAction(l.id)} className="min-w-0 text-left"><p className="truncate font-bold text-gray-900">{l.name}</p><p className="text-xs text-gray-500">{l.admissionNo} · {l.classLevel}</p></button>
                    <button onClick={() => handleSmartAction(l.id)} className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{l.balance.toLocaleString()} UGX</button>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-700">{l.parentName}</p><p className="text-xs text-gray-500">{l.parentPhone}</p></div>
                    <a href={`tel:${l.parentPhone}`} className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">Call parent</a>
                  </div>
                </article>
              ))}
              {filteredDebtors.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No debtors found.</p>}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm whitespace-nowrap">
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
                  {filteredDebtors.map(l => (
                    <tr key={l.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <button onClick={() => handleSmartAction(l.id)} className="flex items-center gap-2 hover:underline text-left">
                          {l.photoUrl ? (
                            <img src={l.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200" />
                          )}
                          <div>
                            <p className="font-bold text-gray-800">{l.name}</p>
                            <p className="text-xs text-gray-500">{l.admissionNo}</p>
                          </div>
                        </button>
                      </td>
                      <td className="p-3">{l.classLevel}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => handleSmartAction(l.id)} className="font-bold text-red-600 bg-red-50 px-2 py-1 rounded hover:bg-red-100 transition border border-red-200 shadow-sm">
                          {l.balance.toLocaleString()} UGX &rarr;
                        </button>
                      </td>
                      <td className="p-3"><p className="text-sm font-semibold">{l.parentName}</p><p className="text-xs text-gray-500">{l.parentPhone}</p></td>
                      <td className="p-3 text-right"><a href={`tel:${l.parentPhone}`} className="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md font-bold text-xs hover:bg-blue-100 transition">Call</a></td>
                    </tr>
                  ))}
                  {filteredDebtors.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No debtors found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {selectedHistoryLearner && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Financial History</h3>
              <button onClick={() => setSelectedHistoryLearnerId(null)} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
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

      {showPayModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b bg-gray-50 p-4">
              <h3 className="font-bold text-gray-800">Record Payment</h3>
              <button onClick={handleCloseModals} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <form action={payAction} className="space-y-4">
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <input type="text" placeholder="Type name or adm no..." value={paySearch} onChange={(e) => { setPaySearch(e.target.value); setSelectedLearnerId(""); }} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                  {paySearch && !selectedLearnerId && (
                    <div className="mt-2 w-full rounded-lg border border-gray-200 bg-white shadow-sm">
                      {filteredPayLearners.map(l => (
                        <div key={l.id} onClick={() => handleSelectLearnerForPay(l.id)} className="p-3 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-0 flex items-center gap-3">
                          {l.photoUrl ? (
                            <img src={l.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200" />
                          )}
                          <div>
                            <span className="font-bold block">{l.name}</span>
                            <span className="text-xs text-gray-500">{l.admissionNo} • {l.classLevel}</span>
                          </div>
                        </div>
                      ))}
                      {filteredPayLearners.length === 0 && <div className="p-3 text-sm text-gray-500">No learners found.</div>}
                    </div>
                  )}
                  <input type="hidden" name="learnerId" value={selectedLearnerId} required />
                </div>

                {selectedLearnerId && learnerInvoices.length === 0 && <p className="text-yellow-700 bg-yellow-50 p-2 text-sm rounded font-semibold">No unpaid invoices. Create one first.</p>}

                {learnerInvoices.length > 0 && (
                  <>
                    <select required name="invoiceId" value={preSelectedInvoiceId} onChange={(e) => setPreSelectedInvoiceId(e.target.value)} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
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
                  <ReceiptModal paymentId={payState.receiptId} buttonText="Print Receipt Now" logoPath={logoPath} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showInvoiceModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b bg-gray-50 p-4">
              <h3 className="font-bold text-gray-800">Create Fee Invoice</h3>
              <button onClick={handleCloseModals} aria-label="Close dialog" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-2xl text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <form action={invAction} className="space-y-4">
                <div className="relative">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Search Learner</label>
                  <input type="text" placeholder="Type name or adm no..." value={invSearch} onChange={(e) => { setInvSearch(e.target.value); setInvoiceLearnerId(""); }} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                  {invSearch && !invoiceLearnerId && (
                    <div className="mt-2 w-full rounded-lg border border-gray-200 bg-white shadow-sm">
                      {filteredInvLearners.map(l => (
                        <div key={l.id} onClick={() => handleSelectLearnerForInvoice(l.id)} className="p-3 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-0 flex items-center gap-3">
                          {l.photoUrl ? (
                            <img src={l.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200" />
                          )}
                          <div>
                            <span className="font-bold block">{l.name}</span>
                            <span className="text-xs text-gray-500">{l.admissionNo} • {l.classLevel}</span>
                          </div>
                        </div>
                      ))}
                      {filteredInvLearners.length === 0 && <div className="p-3 text-sm text-gray-500">No learners found.</div>}
                    </div>
                  )}
                  <input type="hidden" name="learnerId" value={invoiceLearnerId} required />
                </div>

                {invoiceLearnerId && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                        <select name="term" value={invoiceTerm} onChange={(e) => { const nextTerm = e.target.value; setInvoiceTerm(nextTerm); const learner = learners.find(l => l.id === invoiceLearnerId); const boarding = learner?.boardingStatus || "DAY"; const fee = feeStructures.find(f => f.classLevel === learner?.classLevel && f.term.trim().toLowerCase() === nextTerm.trim().toLowerCase() && (f.academicYearId === invoiceYearId || f.academicYearId === null) && (f.boardingStatus === boarding || f.boardingStatus === "ALL")); setSuggestedAmount(fee ? fee.amount.toString() : ""); }} required className="w-full rounded border p-3 text-sm">
                          <option value="">-- Select Term --</option>
                          {availableInvoiceTerms.map((term) => <option key={term.id} value={term.name}>{term.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                        <input type="number" name="amount" value={suggestedAmount} onChange={(e) => setSuggestedAmount(e.target.value)} required className="w-full rounded border p-3 text-sm border-primary/50 bg-blue-50/30" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Academic Year</label>
                      <select name="yearId" required value={invoiceYearId} onChange={(e) => { const nextYearId = e.target.value; const nextTerms = terms.filter((term) => term.academicYearId === nextYearId).sort((a, b) => a.termNumber - b.termNumber); const nextTerm = nextTerms.find((term) => term.status === "ACTIVE") ?? nextTerms[0]; setInvoiceYearId(nextYearId); setInvoiceTerm(nextTerm?.name || ""); const learner = learners.find(l => l.id === invoiceLearnerId); const boarding = learner?.boardingStatus || "DAY"; const fee = feeStructures.find(f => f.classLevel === learner?.classLevel && f.term.trim().toLowerCase() === (nextTerm?.name || "").trim().toLowerCase() && (f.academicYearId === nextYearId || f.academicYearId === null) && (f.boardingStatus === boarding || f.boardingStatus === "ALL")); setSuggestedAmount(fee ? fee.amount.toString() : ""); }} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                        <option value="">-- Select Academic Year --</option>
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