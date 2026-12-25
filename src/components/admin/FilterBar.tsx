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

  // Search the already server-filtered learner register as the user types.
  // Preserve the other active filters and reset pagination for a new query.
  useEffect(() => {
    const currentQuery = searchParams.get("q") || "";
    if (q === currentQuery) return;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const term = q.trim();
      if (term) params.set("q", term);
      else params.delete("q");
      params.delete("page");
      const query = params.toString();
      router.replace(query ? `/admin/learners?${query}` : "/admin/learners", { scroll: false });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [q, router, searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cls) params.set("class", cls);
    if (sex) params.set("sex", sex);
    if (fees) params.set("fees", fees);
    if (att) params.set("att", att);
    if (date) params.set("date", date);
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
      <button onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} className="flex min-h-12 w-full items-center justify-between gap-3 bg-gray-50 p-3 text-left transition-colors hover:bg-gray-100 sm:p-4">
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
              <button onClick={() => removeFilter(f.key)} aria-label={`Remove ${f.label} filter`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-blue-400 transition hover:bg-red-50 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-blue-500"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </span>
          ))}
          <button onClick={clearFilters} className="ml-auto inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-bold text-red-500 hover:text-red-700 hover:underline focus:outline-none focus:ring-2 focus:ring-red-500">Clear All</button>
        </div>
      )}

      {isOpen && (
        <form id="learner-filter-fields" onSubmit={handleSearch} className="space-y-4 border-t border-gray-100 p-3 animate-in slide-in-from-top-2 fade-in duration-200 sm:p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="learner-filter-q" className="mb-1 block text-xs font-semibold text-gray-600">Name or Adm No</label>
              <input id="learner-filter-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. John" className="min-h-11 w-full min-w-0 rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none transition" />
            </div>
            <div>
              <label htmlFor="learner-filter-class" className="mb-1 block text-xs font-semibold text-gray-600">Class</label>
              <select id="learner-filter-class" value={cls} onChange={(e) => setCls(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All Classes</option>
                <option value="Daycare">Daycare</option><option value="Baby Class">Baby Class</option><option value="Middle Class">Middle Class</option><option value="Top Class">Top Class</option><option value="P1">P1</option><option value="P2">P2</option><option value="P3">P3</option><option value="P4">P4</option><option value="P5">P5</option><option value="P6">P6</option><option value="P7">P7</option>
              </select>
            </div>
            <div>
              <label htmlFor="learner-filter-status" className="mb-1 block text-xs font-semibold text-gray-600">Status</label>
              <select id="learner-filter-status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="TRANSFERRED">Transferred</option><option value="GRADUATED">Graduated</option><option value="ALL">All Statuses</option>
              </select>
            </div>
            <div>
              <label htmlFor="learner-filter-sex" className="mb-1 block text-xs font-semibold text-gray-600">Sex</label>
              <select id="learner-filter-sex" value={sex} onChange={(e) => setSex(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option><option value="Male">Male</option><option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label htmlFor="learner-filter-fees" className="mb-1 block text-xs font-semibold text-gray-600">Fees Status</label>
              <select id="learner-filter-fees" value={fees} onChange={(e) => setFees(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option><option value="cleared">Cleared</option><option value="owing">Owing Balance</option>
              </select>
            </div>
            <div>
              <label htmlFor="learner-filter-attendance" className="mb-1 block text-xs font-semibold text-gray-600">Attendance</label>
              <select id="learner-filter-attendance" value={att} onChange={(e) => setAtt(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none">
                <option value="">All</option><option value="present">Present</option><option value="absent">Absent</option><option value="left">Departed</option>
              </select>
            </div>
            <div>
              <label htmlFor="learner-filter-date" className="mb-1 block text-xs font-semibold text-gray-600">Date</label>
              <input id="learner-filter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border-gray-300 border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none" />
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setIsOpen(false)} className="min-h-11 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">Cancel</button>
            <button type="submit" className="min-h-11 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark">Apply Filters</button>
          </div>
        </form>
      )}
    </div>
  );
}