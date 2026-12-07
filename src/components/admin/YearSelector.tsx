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
    <div className="flex items-center gap-2 bg-white border-2 border-gray-300 rounded-md px-3 py-1.5 shadow-sm">
      <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <select 
        value={selectedYear}
        onChange={handleYearChange}
        className="text-sm font-bold text-gray-800 outline-none bg-transparent cursor-pointer"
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