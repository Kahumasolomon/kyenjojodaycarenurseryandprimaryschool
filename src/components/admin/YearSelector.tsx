"use client";

import { useRouter, useSearchParams } from "next/navigation";

export default function YearSelector({ 
  academicYears, 
  selectedYear 
}: { 
  academicYears: { id: string; name: string; isCurrent: boolean }[], 
  selectedYear: string 
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newYear = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", newYear);
    router.push(`/admin/learners?${params.toString()}`);
  };

  return (
    <div className="flex min-h-11 min-w-0 items-center gap-2 rounded-md border-2 border-gray-300 bg-white px-3 py-1.5 shadow-sm">
      <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <select 
        value={selectedYear}
        onChange={handleYearChange}
        aria-label="Select academic year"
        className="min-h-10 min-w-0 flex-1 bg-transparent text-sm font-bold text-gray-800 outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {academicYears.length === 0 && <option value={new Date().getFullYear().toString()}>{new Date().getFullYear()} (Current)</option>}
        {academicYears.map(y => (
          <option key={y.id} value={y.name}>
            {y.name} {y.isCurrent ? "(Current)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}