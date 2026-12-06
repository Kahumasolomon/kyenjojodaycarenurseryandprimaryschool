"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function FilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isOpen, setIsOpen] = useState(false);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [cls, setCls] = useState(searchParams.get("class") || "");
  const [sex, setSex] = useState(searchParams.get("sex") || "");
  const [fees, setFees] = useState(searchParams.get("fees") || "");
  const [att, setAtt] = useState(searchParams.get("att") || "");
  const [date, setDate] = useState(searchParams.get("date") || "");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cls) params.set("class", cls);
    if (sex) params.set("sex", sex);
    if (fees) params.set("fees", fees);
    if (att) params.set("att", att);
    if (date) params.set("date", date);
    router.push(`/admin/learners?${params.toString()}`);
  };

  const handleClear = () => {
    setQ(""); setCls(""); setSex(""); setFees(""); setAtt(""); setDate("");
    router.push("/admin/learners");
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden">
      {/* Mobile Filter Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="w-full flex items-center justify-between p-4 bg-gray-50 md:hidden font-bold text-gray-700"
      >
        <span className="flex items-center gap-2">
          <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
          Search & Filter
        </span>
        <span>{isOpen ? "▲" : "▼"}</span>
      </button>

      {/* Form Content */}
      <form onSubmit={handleSearch} className={`p-4 space-y-4 ${isOpen ? "block" : "hidden md:block"}`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Search Name or Adm No</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. John or KDC-001" className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none transition" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Class</label>
            <select value={cls} onChange={(e) => setCls(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">All Classes</option>
              <option value="Daycare">Daycare</option>
              <option value="Baby Class">Baby Class</option>
              <option value="Middle Class">Middle Class</option>
              <option value="Top Class">Top Class</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
              <option value="P4">P4</option>
              <option value="P5">P5</option>
              <option value="P6">P6</option>
              <option value="P7">P7</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Sex</label>
            <select value={sex} onChange={(e) => setSex(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">All</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Fees Status</label>
            <select value={fees} onChange={(e) => setFees(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">All</option>
              <option value="cleared">Cleared</option>
              <option value="owing">Owing Balance</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Attendance</label>
            <select value={att} onChange={(e) => setAtt(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">All</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="left">Departed (Left)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Select Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none" />
          </div>
        </div>
        
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={handleClear} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">
            Clear
          </button>
          <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition shadow-sm">
            Apply Filters
          </button>
        </div>
      </form>
    </div>
  );
}