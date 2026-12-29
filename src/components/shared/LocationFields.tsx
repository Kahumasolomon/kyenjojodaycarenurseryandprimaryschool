"use client";

import { useEffect, useState } from "react";

type Place = { id: string; name: string };
export type LocationValues = {
  country?: string; region?: string; district?: string; county?: string;
  subcounty?: string; parish?: string; village?: string;
};
type Props = {
  value?: LocationValues;
  onChange?: (next: LocationValues) => void;
  initialValue?: LocationValues;
  idPrefix?: string;
  disabled?: boolean;
};

const levels = [
  { key: "region", label: "Region" },
  { key: "district", label: "District / City" },
  { key: "county", label: "County / Municipality" },
  { key: "subcounty", label: "Sub-county / Town Council / Division" },
  { key: "parish", label: "Parish / Ward" },
  { key: "village", label: "Village / Cell / Zone" },
] as const;
const order = ["region", "district", "county", "subcounty", "parish", "village"] as const;

export default function LocationFields({ value, onChange, initialValue, idPrefix = "location", disabled = false }: Props) {
  const [localValue, setLocalValue] = useState<LocationValues>(initialValue || { country: "Uganda" });
  const current = value ?? localValue;
  const change = onChange ?? setLocalValue;
  const [countries, setCountries] = useState<Place[]>([]);
  const [places, setPlaces] = useState<Record<string, Place[]>>({});
  const [ids, setIds] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/locations?level=country").then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
      if (active) setCountries(Array.isArray(rows) ? rows : []);
    }).catch(() => { if (active) setLoadError("Country list unavailable. You can enter the country manually."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (current.country?.toLowerCase() === "uganda" && !ids.region) {
      let active = true;
      setLoading(s => ({ ...s, region: true }));
      fetch("/api/locations?level=region").then(r => r.ok ? r.json() : Promise.reject()).then((rows: Place[]) => {
        if (!active) return;
        setPlaces(s => ({ ...s, region: rows }));
        const match = rows.find(p => p.name.toLowerCase() === (current.region || "").toLowerCase());
        if (match) setIds(s => ({ ...s, region: match.id }));
      }).catch(() => active && setLoadError("Uganda location list unavailable. Use the manual fields below.")).finally(() => active && setLoading(s => ({ ...s, region: false })));
      return () => { active = false; };
    }
  }, [current.country, current.region, ids.region]);

  const parentIds: Record<string, string> = {
    district: ids.region || "",
    county: ids.district || "",
    subcounty: ids.county || "",
    parish: ids.subcounty || "",
    village: ids.parish || "",
  };

  useEffect(() => {
    let cancelled = false;
    async function loadNext(index: number) {
      if (index >= order.length - 1 || cancelled) return;
      const key = order[index + 1];
      const parentId = key === "district" ? ids.region : parentIds[key];
      if (!parentId) return;
      if (places[key]?.length && places[key].some(p => p.id === ids[key])) {
        await loadNext(index + 1);
        return;
      }
      setLoading(s => ({ ...s, [key]: true }));
      try {
        const response = await fetch(`/api/locations?level=${key}&parentId=${encodeURIComponent(parentId)}`);
        if (!response.ok) throw new Error("Location list unavailable");
        const rows: Place[] = await response.json();
        if (cancelled) return;
        setPlaces(s => ({ ...s, [key]: rows }));
        const valueKey = key as keyof LocationValues;
        const existing = current[valueKey] || "";
        const match = rows.find(p => p.name.toLowerCase() === existing.toLowerCase());
        if (match) {
          setIds(s => ({ ...s, [key]: match.id }));
          await loadNext(index + 1);
        } else if (!existing) {
          setIds(s => ({ ...s, [key]: "" }));
        }
      } catch {
        if (!cancelled) setLoadError("Some location options could not be loaded. You can enter the missing location manually.");
      } finally {
        if (!cancelled) setLoading(s => ({ ...s, [key]: false }));
      }
    }
    if (current.country?.toLowerCase() === "uganda" && ids.region) void loadNext(0);
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.country, current.region, current.district, current.county, current.subcounty, current.parish, current.village, ids.region, ids.district, ids.county, ids.subcounty, ids.parish]);

  const isUganda = current.country?.toLowerCase() === "uganda";
  function setCountry(country: string) {
    change({ country, region: "", district: "", county: "", subcounty: "", parish: "", village: "" });
    setIds({});
    setPlaces({});
    setManual({});
    setLoadError("");
  }
  function selectPlace(key: typeof levels[number]["key"], id: string) {
    const selected = places[key]?.find(p => p.id === id);
    const index = order.indexOf(key);
    const reset = order.slice(index + 1);
    const nextIds = { ...ids, [key]: id };
    reset.forEach(k => { delete nextIds[k]; });
    const next: LocationValues = { ...current, [key]: selected?.name || "" };
    reset.forEach(k => { (next as any)[k] = ""; });
    setManual(s => ({ ...s, [key]: selected?.name || "" }));
    setIds(nextIds);
    setPlaces(existing => { const copy = { ...existing }; reset.forEach(k => { delete copy[k]; }); return copy; });
    change(next);
  }
  function updateManual(key: typeof levels[number]["key"], text: string) {
    const index = order.indexOf(key);
    const reset = order.slice(index + 1);
    setManual(s => ({ ...s, [key]: text }));
    setIds(existing => { const next = { ...existing, [key]: "" }; reset.forEach(k => delete next[k]); return next; });
    setPlaces(existing => { const next = { ...existing }; reset.forEach(k => { delete next[k]; }); return next; });
    const next: LocationValues = { ...current, [key]: text };
    reset.forEach(k => { (next as any)[k] = ""; });
    change(next);
  }
  const countryKnown = countries.some(c => c.name === current.country);
  const showCountryManual = current.country === "Other" || (!!current.country && !countryKnown && current.country !== "Uganda");

  return <div className="grid gap-4 sm:grid-cols-2">
    <div>
      <label htmlFor={`${idPrefix}-country`} className="mb-1 block text-sm font-medium">Country</label>
      <select id={`${idPrefix}-country`} name="country" disabled={disabled} value={current.country || "Uganda"} onChange={e => setCountry(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white p-3">
        <option value="">Select country</option>
        {countries.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        {!countries.length && <option value="Uganda">Uganda</option>}
        {current.country && current.country !== "Uganda" && current.country !== "Other" && !countryKnown && <option value={current.country}>{current.country}</option>}
        <option value="Other">Other / not listed</option>
      </select>
    </div>
    {showCountryManual && <div>
      <label htmlFor={`${idPrefix}-country-other`} className="mb-1 block text-sm font-medium">Enter country</label>
      <input id={`${idPrefix}-country-other`} value={current.country === "Other" ? (manual.country || "") : current.country || ""} onChange={e => { setManual(s => ({ ...s, country: e.target.value })); change({ ...current, country: e.target.value }); }} placeholder="Type country name" className="w-full rounded-lg border border-slate-300 p-3" />
    </div>}
    {isUganda && levels.map(({ key, label }) => {
      const selectedValue = current[key] || "";
      const options = places[key] || [];
      const available = key === "region" || Boolean(parentIds[key]);
      const labelId = `${idPrefix}-${key}`;
      return <div key={key}>
        <label htmlFor={labelId} className="mb-1 block text-sm font-medium">{label} <span className="font-normal text-slate-500">(optional)</span></label>
        <select id={labelId} name={`${key}Id`} disabled={disabled || !available || loading[key]} value={ids[key] || ""} onChange={e => selectPlace(key, e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white p-3 disabled:bg-slate-100">
          <option value="">{loading[key] ? "Loading…" : `Select ${label.toLowerCase()}`}</option>
          {options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
        <input type="hidden" name={key} value={selectedValue} />
        <input aria-label={`Enter ${label.toLowerCase()} manually if not listed`} value={manual[key] ?? selectedValue} onChange={e => updateManual(key, e.target.value)} placeholder={`Or type ${label.toLowerCase()} if not listed`} className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm" />
      </div>;
    })}
    {!isUganda && levels.map(({ key }) => <div key={key}>
      <label htmlFor={`${idPrefix}-${key}-manual`} className="mb-1 block text-sm font-medium">{key === "region" ? "State / Province / Region" : key === "district" ? "District / City" : key === "county" ? "County / Municipality" : key === "subcounty" ? "Sub-county / Area" : key === "parish" ? "Parish / Neighbourhood" : "Village / Locality"}</label>
      <input id={`${idPrefix}-${key}-manual`} name={key} value={current[key] || ""} onChange={e => change({ ...current, [key]: e.target.value })} placeholder="Enter if applicable" className="w-full rounded-lg border border-slate-300 p-3" />
    </div>)}
    {loadError && <p role="status" className="text-xs text-amber-700 sm:col-span-2">{loadError}</p>}
  </div>;
}
