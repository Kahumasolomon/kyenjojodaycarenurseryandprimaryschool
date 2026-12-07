"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

export default function FilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);

  const [q, setQ] = useState("");
  const [cls, setCls] = useState("");
  const [sex, setSex] = useState("");
  const [fees, setFees] = useState("");
  const [att, setAtt] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("ACTIVE");

  useEffect(() => {
    setQ(searchParams.get("q") || "");
    setCls(searchParams.get("class") || "");
    setSex(searchParams.get("sex") || "");
    setFees(searchParams.get("fees") || "");
    setAtt(searchParams.get("att") || "");
    setDate(searchParams.get("date") || "");
    setStatus(searchParams.get("status") || "ACTIVE");
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cls) params.set("class", cls);
    if (sex) params.set("sex", sex);
    if (fees) params.set("fees", fees);
    if (att) params.set("att", att);
    if (date) params.set("date", date);
    
    // If "ALL" is selected, we don't set the param, so it shows all.
    if (status && status !== "ALL") params.set("status", status);

    router.push(`/admin/learners?${params.toString()}`);
    setIsOpen(false);
  };

  const removeFilter = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    router.push(`/admin/learners?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push("/admin/learners");
    setIsOpen(false);
  };

  const activeFilters = [];
  if (searchParams.get("q")) activeFilters.push({ label: `Search: ${searchParams.get("q")}`, key: "q" });
  if (searchParams.get("class")) activeFilters.push({ label: `Class: ${searchParams.get("class")}`, key: "class" });
  if (searchParams.get("sex")) activeFilters.push({ label: `Sex: ${searchParams.get("sex")}`, key: "sex" });
  if (searchParams.get("fees") === "cleared") activeFilters.push({ label: `Fees: Cleared`, key: "fees" });
  if (searchParams.get("fees") === "owing") activeFilters.push({ label: `Fees: Owing`, key: "fees" });
  if (searchParams.get("att")) activeFilters.push({ label: `Status: ${searchParams.get("att")}`, key: "att" });
  if (searchParams.get("date")) activeFilters.push({ label: `Date: ${searchParams.get("date")}`, key: "date" });
  if (searchParams.get("status")) activeFilters.push({ label: `Status: ${searchParams.get("status")}`, key: "status" });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden transition-all duration-300">
      <button onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors">
        <div className="flex items-center gap-2 text-primary font-bold">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
          Search & Filter
        </div>
        <svg className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>

      {activeFilters.length > 0 && (
        <div className="px-4 py-3 border-t border-gray-100 flex flex-wrap items-center gap-2 bg-blue-50/30">
          <span className="text-xs font-semibold text-gray-500 mr-1">Active:</span>
          {activeFilters.map((f) => (
            <span key={f.key} className="inline-flex items-center gap-1 bg-white border border-blue-200 text-blue-800 text-xs px-2.5 py-1 rounded-md shadow-sm font-medium">
              {f.label}
              <button onClick={() => removeFilter(f.key)} className="text-blue-400 hover:text-red-500 hover:bg-red-50 rounded-full p-0.5 transition"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </span>
          ))}
          <button onClick={clearFilters} className="text-xs font-bold text-red-500 hover:text-red-700 hover:underline ml-auto">Clear All</button>
        </div>
      )}

      {isOpen && (
        <form onSubmit={handleSearch} className="p-4 border-t border-gray-100 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Name or Adm No</label>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. John" className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none transition" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Class</label>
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
              <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="TRANSFERRED">Transferred</option>
                <option value="GRADUATED">Graduated</option>
                <option value="ALL">All Statuses</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Sex</label>
              <select value={sex} onChange={(e) => setSex(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Fees Status</label>
              <select value={fees} onChange={(e) => setFees(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option>
                <option value="cleared">Cleared</option>
                <option value="owing">Owing Balance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Attendance</label>
              <select value={att} onChange={(e) => setAtt(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="left">Departed (Left)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Date (Attendance)</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none" />
            </div>
          </div>
          
          <div className="flex gap-2 justify-end pt-2">
            <button type="button" onClick={() => setIsOpen(false)} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">Cancel</button>
            <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition shadow-sm">Apply Filters</button>
          </div>
        </form>
      )}
    </div>
  );
}