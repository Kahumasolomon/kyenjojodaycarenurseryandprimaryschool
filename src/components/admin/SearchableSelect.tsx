"use client";

import { useState, useRef, useEffect } from "react";

export default function SearchableSelect({ 
  options, 
  value, 
  onChange, 
  placeholder = "Select...",
  name
}: { 
  options: string[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder?: string,
  name?: string 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative" ref={wrapperRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <div 
        className="w-full rounded border p-2.5 text-sm bg-white cursor-pointer flex justify-between items-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={value ? "text-gray-800" : "text-gray-400"}>{value || placeholder}</span>
        <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-2 border-b">
            <input 
              type="text" 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded border p-1.5 text-sm outline-none focus:border-primary"
              autoFocus
            />
          </div>
          <ul className="max-h-48 overflow-y-auto">
            {filtered.map(opt => (
              <li 
                key={opt} 
                onClick={() => { onChange(opt); setIsOpen(false); setSearch(""); }}
                className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 ${value === opt ? 'bg-blue-50 text-primary font-semibold' : 'text-gray-700'}`}
              >
                {opt}
              </li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-2 text-sm text-gray-400">No results</li>}
          </ul>
        </div>
      )}
    </div>
  );
}