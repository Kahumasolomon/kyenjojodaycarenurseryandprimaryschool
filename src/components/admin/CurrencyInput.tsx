"use client";

import { useState } from "react";

export default function CurrencyInput({ 
  name, 
  defaultValue = "", 
  required = false,
  placeholder = "0",
  className = ""
}: { 
  name: string; 
  defaultValue?: string | number; 
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const formatValue = (val: string) => {
    const numeric = val.replace(/\D/g, "");
    if (!numeric) return "";
    return parseInt(numeric, 10).toLocaleString("en-US");
  };

  const [displayValue, setDisplayValue] = useState(formatValue(String(defaultValue)));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDisplayValue(formatValue(raw));
  };

  return (
    <>
      {/* The hidden input sends the raw number without commas to the server */}
      <input type="hidden" name={name} value={displayValue.replace(/,/g, "")} />
      {/* The visible input formats with commas */}
      <input
        type="text"
        inputMode="numeric"
        aria-label={name}
        value={displayValue}
        onChange={handleChange}
        required={required}
        placeholder={placeholder}
        className={`min-h-11 w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none ${className}`}
      />
    </>
  );
}