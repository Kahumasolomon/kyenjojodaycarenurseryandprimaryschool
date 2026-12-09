"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PrintListModal from "@/components/admin/PrintListModal";

export default function BursarClient({ 
  user, learners, years, currentYear, stats, currentTab, searchParams 
}: { 
  user: any, learners: any[], years: any[], currentYear: string, stats: any, currentTab: string, searchParams: any 
}) {
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.q || "");
  const [cls, setCls] = useState(searchParams.class || "");

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (cls) params.set("class", cls);
    if (currentYear) params.set("year", currentYear);
    params.set("tab", currentTab);
    router.push(`/bursar?${params.toString()}`);
  };

  const changeYear = (yr: string) => {
    const params = new URLSearchParams(searchParams);
    if (yr) params.set("year", yr);
    else params.delete("year");
    router.push(`/bursar?${params.toString()}`);
  };

  const changeTab = (newTab: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("tab", newTab);
    router.push(`/bursar?${params.toString()}`);
  };

  // Filter learners based on tab
  const displayedLearners = learners.filter(l => {
    if (currentTab === "defaulters") return l.balance > 0;
    if (currentTab === "paid") return l.status === "PAID";
    return true; // "all"
  });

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
          <button onClick={() => changeTab("defaulters")} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-bold transition ${currentTab === 'defaulters' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>Debtors (Owing)</button>
          <button onClick={() => changeTab("paid")} className={`w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition ${currentTab === 'paid' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>Fully Paid</button>
          <button onClick={() => changeTab("all")} className={`w-full text-left px-4 py-2 rounded-lg text-sm font-bold transition ${currentTab === 'all' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>All Learners</button>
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
        
        {/* HEADER & STATS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">School Finance</h1>
            <p className="text-sm text-gray-500">Track fees, chase balances, and print reports.</p>
          </div>
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 shadow-sm">
            <span className="text-xs font-bold text-gray-500 uppercase">Academic Year:</span>
            <select 
              value={currentYear} 
              onChange={(e) => changeYear(e.target.value)}
              className="text-sm font-bold text-gray-800 outline-none bg-transparent cursor-pointer"
            >
              <option value="">Current Year</option>
              {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Total Billed</p>
            <p className="text-2xl font-bold text-gray-800 mt-2">{stats.totalBilled.toLocaleString()} <span className="text-sm font-normal">UGX</span></p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Total Collected</p>
            <p className="text-2xl font-bold text-green-600 mt-2">{stats.totalPaid.toLocaleString()} <span className="text-sm font-normal">UGX</span></p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm border-l-4 border-l-red-500">
            <p className="text-xs font-bold text-red-500 uppercase tracking-wide">Outstanding</p>
            <p className="text-2xl font-bold text-red-600 mt-2">{stats.totalBalance.toLocaleString()} <span className="text-sm font-normal">UGX</span></p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Debtors</p>
            <p className="text-2xl font-bold text-orange-500 mt-2">{stats.defaultersCount} <span className="text-sm font-normal">Learners</span></p>
          </div>
        </div>

        {/* FILTER BAR & PRINT */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col sm:flex-row gap-4 items-end justify-between">
          <form onSubmit={handleFilter} className="flex-1 flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search Name or Adm No..." className="w-full rounded border p-2.5 text-sm" />
            </div>
            <div className="w-full sm:w-48">
              <select value={cls} onChange={e => setCls(e.target.value)} className="w-full rounded border p-2.5 text-sm">
                <option value="">All Classes</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
                <option value="P4">P4</option>
                <option value="P5">P5</option>
                <option value="P6">P6</option>
                <option value="P7">P7</option>
              </select>
            </div>
            <button type="submit" className="bg-gray-900 text-white px-6 py-2.5 rounded-md font-bold text-sm hover:bg-black transition">Filter</button>
          </form>
          
          <div className="flex gap-2">
            <PrintListModal 
              data={displayedLearners} 
              year={currentYear || "Current"} 
              title={currentTab === "defaulters" ? "List of Debtors" : "Fee Collection List"} 
            />
          </div>
        </div>

        {/* LEARNERS TABLE */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 font-semibold text-gray-600">Learner</th>
                <th className="px-4 py-3 font-semibold text-gray-600">Class</th>
                <th className="px-4 py-3 font-semibold text-gray-600 text-right">Billed</th>
                <th className="px-4 py-3 font-semibold text-gray-600 text-right">Paid</th>
                <th className="px-4 py-3 font-semibold text-gray-600 text-right">Balance</th>
                <th className="px-4 py-3 font-semibold text-gray-600 text-center">Status</th>
                <th className="px-4 py-3 font-semibold text-gray-600 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayedLearners.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3">
                    <p className="font-bold text-gray-800">{l.name}</p>
                    <p className="text-xs text-gray-500">{l.admissionNo}</p>
                  </td>
                  <td className="px-4 py-3 font-medium">{l.classLevel}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{l.billed.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-green-600 font-semibold">{l.paid.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-bold text-red-600">
                    {l.balance > 0 ? l.balance.toLocaleString() : "-"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {l.status === "PAID" && <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">PAID</span>}
                    {l.status === "OWING" && <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">OWING</span>}
                    {l.status === "UNBILLED" && <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-bold">NO BILL</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a href={`tel:${l.parentPhone}`} className="inline-block bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md font-bold text-xs hover:bg-blue-100 transition">
                      Call Parent
                    </a>
                  </td>
                </tr>
              ))}
              {displayedLearners.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">No learners found matching this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>

      </main>
    </div>
  );
}