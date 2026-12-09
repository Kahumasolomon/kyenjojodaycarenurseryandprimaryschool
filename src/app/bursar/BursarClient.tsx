"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useFormState } from "react-dom";
import { createInvoiceAction, recordPaymentAction, type FinanceState } from "./actions";
import ReceiptModal from "@/components/admin/ReceiptModal";
import PrintListModal from "@/components/admin/PrintListModal";

export default function BursarClient({ 
  user, learners, years, currentYear, stats, currentTab, searchParams, allInvoices, allPayments
}: { 
  user: any, learners: any[], years: any[], currentYear: string, stats: any, currentTab: string, searchParams: any, allInvoices: any[], allPayments: any[] 
}) {
  const [activeTab, setActiveTab] = useState("overview");
  
  // Payment Form State
  const [payState, payAction] = useFormState(recordPaymentAction, { error: null, success: false });
  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [learnerInvoices, setLearnerInvoices] = useState<any[]>([]);
  
  // Invoice Form State
  const [invState, invAction] = useFormState(createInvoiceAction, { error: null, success: false });

  // Load invoices when a learner is selected for payment
  const handleLearnerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedLearnerId(id);
    if (id) {
      const invoices = allInvoices.filter(inv => inv.learnerId === id && inv.balance > 0);
      setLearnerInvoices(invoices);
    } else {
      setLearnerInvoices([]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-gray-900 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-auto bg-white rounded p-1" />
          <div>
            <h1 className="font-bold text-sm leading-tight">Finance Portal</h1>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5">Bursar</p>
          </div>
        </div>
        <div className="p-4 space-y-2 flex-1">
          <button onClick={() => setActiveTab("overview")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'overview' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>Dashboard Overview</button>
          <button onClick={() => setActiveTab("pay")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'pay' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>Record Payment</button>
          <button onClick={() => setActiveTab("invoice")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${activeTab === 'invoice' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>Create Invoice</button>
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
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Finance Management</h1>
            <p className="text-sm text-gray-500">Manage invoices, payments, and school fees.</p>
          </div>
        </div>

        {/* ----------------- TAB 1: OVERVIEW ----------------- */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p>
                <p className="text-2xl font-bold text-gray-800 mt-2">{stats.totalBilled.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-xs font-bold text-gray-500 uppercase">Total Collected</p>
                <p className="text-2xl font-bold text-green-600 mt-2">{stats.totalPaid.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm border-l-4 border-l-red-500">
                <p className="text-xs font-bold text-red-500 uppercase">Outstanding</p>
                <p className="text-2xl font-bold text-red-600 mt-2">{stats.totalBalance.toLocaleString()} UGX</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-xs font-bold text-gray-500 uppercase">Debtors</p>
                <p className="text-2xl font-bold text-orange-500 mt-2">{stats.defaultersCount} Learners</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col sm:flex-row gap-4 items-end justify-between">
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-bold text-gray-500 uppercase">Filter Year:</span>
                <select 
                  value={currentYear} 
                  onChange={(e) => {
                    const params = new URLSearchParams(searchParams);
                    if (e.target.value) params.set("year", e.target.value);
                    else params.delete("year");
                    window.location.href = `/bursar?${params.toString()}`;
                  }}
                  className="text-sm font-bold text-gray-800 outline-none bg-transparent cursor-pointer"
                >
                  <option value="">All Years</option>
                  {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
                </select>
              </div>
              <PrintListModal data={learners.filter(l => l.balance > 0)} year={currentYear || "Current"} title="Debtors List" />
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-gray-50">
                <h2 className="font-bold text-gray-800">Outstanding Balances (Debtors)</h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-gray-600">Learner</th>
                    <th className="px-4 py-3 font-semibold text-gray-600">Class</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 text-right">Balance</th>
                    <th className="px-4 py-3 font-semibold text-gray-600 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {learners.filter(l => l.balance > 0).map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <p className="font-bold text-gray-800">{l.name}</p>
                        <p className="text-xs text-gray-500">{l.admissionNo}</p>
                      </td>
                      <td className="px-4 py-3 font-medium">{l.classLevel}</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">{l.balance.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <a href={`tel:${l.parentPhone}`} className="inline-block bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md font-bold text-xs hover:bg-blue-100 transition">Call Parent</a>
                      </td>
                    </tr>
                  ))}
                  {learners.filter(l => l.balance > 0).length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No outstanding balances found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------- TAB 2: RECORD PAYMENT ----------------- */}
        {activeTab === "pay" && (
          <div className="max-w-2xl mx-auto bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-in slide-in-from-bottom-4">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Record Payment</h2>
            <p className="text-sm text-gray-500 mb-6">Select a learner, choose their invoice, and record the amount paid.</p>
            
            <form action={payAction} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Select Learner</label>
                <select required name="learnerId" value={selectedLearnerId} onChange={handleLearnerChange} className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">-- Choose Learner --</option>
                  {learners.map(l => <option key={l.id} value={l.id}>{l.name} ({l.admissionNo}) - {l.classLevel}</option>)}
                </select>
              </div>

              {selectedLearnerId && learnerInvoices.length === 0 && (
                <div className="bg-yellow-50 text-yellow-800 p-3 rounded text-sm font-semibold">
                  This learner has no unpaid invoices. Please create an invoice first.
                </div>
              )}

              {learnerInvoices.length > 0 && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Select Invoice</label>
                    <select required name="invoiceId" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">-- Choose Invoice --</option>
                      {learnerInvoices.map(inv => (
                        <option key={inv.id} value={inv.id}>{inv.term} - Balance: {inv.balance.toLocaleString()} UGX</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Amount Received (UGX)</label>
                      <input type="number" name="amount" required min="1" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Payment Method</label>
                      <select name="method" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                        <option value="CASH">Cash</option>
                        <option value="MOBILE_MONEY">Mobile Money (MTN/Airtel)</option>
                        <option value="BANK">Bank Transfer</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Reference / Receipt No (Optional)</label>
                    <input name="reference" placeholder="e.g. MoMo Transaction ID" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                  </div>
                  
                  {payState?.error && <p className="text-red-600 text-sm font-bold bg-red-50 p-2 rounded">{payState.error}</p>}
                  
                  <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black transition shadow-sm">
                    Save Payment & Generate Receipt
                  </button>
                </>
              )}
            </form>

            {/* Show receipt modal immediately on success */}
            {payState?.success && payState.receiptId && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex justify-between items-center">
                <p className="text-green-800 font-bold text-sm">Payment recorded successfully!</p>
                <ReceiptModal paymentId={payState.receiptId} buttonText="Print Receipt Now" />
              </div>
            )}
          </div>
        )}

        {/* ----------------- TAB 3: CREATE INVOICE ----------------- */}
        {activeTab === "invoice" && (
          <div className="max-w-2xl mx-auto bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-in slide-in-from-bottom-4">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Create Fee Invoice</h2>
            <p className="text-sm text-gray-500 mb-6">Bill a learner for a specific term.</p>
            
            <form action={invAction} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Select Learner</label>
                <select required name="learnerId" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">-- Choose Learner --</option>
                  {learners.map(l => <option key={l.id} value={l.id}>{l.name} ({l.admissionNo}) - {l.classLevel}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Term</label>
                  <input name="term" required placeholder="e.g. Term 1 2024" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Amount (UGX)</label>
                  <input type="number" name="amount" required min="1" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Academic Year (Optional)</label>
                <select name="yearId" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">-- Current Year --</option>
                  {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
                </select>
              </div>
              
              {invState?.error && <p className="text-red-600 text-sm font-bold bg-red-50 p-2 rounded">{invState.error}</p>}
              {invState?.success && <p className="text-green-600 text-sm font-bold bg-green-50 p-2 rounded">Invoice created successfully!</p>}

              <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition shadow-sm">
                Generate Invoice
              </button>
            </form>
          </div>
        )}

      </main>
    </div>
  );
}