"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function LiveSearchInput({
  param = "q", placeholder, ariaLabel, className = "", clearParams = [],
}: {
  param?: string; placeholder: string; ariaLabel: string; className?: string; clearParams?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get(param) || "";
  const clearParamsKey = clearParams.join("\\u0000");
  const [value, setValue] = useState(current);

  useEffect(() => { setValue(current); }, [current]);

  useEffect(() => {
    if (value === current) return;
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const term = value.trim();
      if (term) params.set(param, term); else params.delete(param);
      params.delete("page");
      clearParamsKey.split("\\u0000").filter(Boolean).forEach((key) => params.delete(key));
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [value, current, param, pathname, router, searchParams, clearParamsKey]);

  return (
    <input type="search" value={value} onChange={(event) => setValue(event.target.value)}
      placeholder={placeholder} aria-label={ariaLabel} autoComplete="off"
      className={className} />
  );
}
