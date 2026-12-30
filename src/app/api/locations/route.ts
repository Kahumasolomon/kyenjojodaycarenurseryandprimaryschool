import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API = "https://opendata.ssmusoke.dev/api/v1";
const collections: Record<string, { path: string; filter?: string; parentType?: string }> = {
  region: { path: "regions" },
  district: { path: "districts", parentType: "regions" },
  county: { path: "counties", filter: "district" },
  subcounty: { path: "sub-counties", filter: "county" },
  parish: { path: "parishes", filter: "subCounty" },
  village: { path: "villages", filter: "parish" },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level") || "";
  if (level === "country") {
    try {
      const response = await fetch("https://restcountries.com/v3.1/all?fields=name,cca2", { next: { revalidate: 604800 } });
      if (!response.ok) throw new Error("Country directory unavailable");
      const data = await response.json();
      const countries = (Array.isArray(data) ? data : []).map((item: any) => ({
        id: String(item.cca2 || ""),
        name: String(item.name?.common || ""),
      })).filter((item: any) => item.id && item.name).sort((a: any, b: any) => a.name.localeCompare(b.name));
      return NextResponse.json(countries, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400" } });
    } catch {
      return NextResponse.json({ error: "Country list is temporarily unavailable." }, { status: 502 });
    }
  }

  const config = collections[level];
  if (!config) return NextResponse.json({ error: "Unsupported location level." }, { status: 400 });
  const parentId = searchParams.get("parentId");
  if (config.filter && (!parentId || !/^\d+$/.test(parentId))) {
    return NextResponse.json([]);
  }
  const endpoint = new URL(`${API}/${config.path}`);
  endpoint.searchParams.set("format", "json");
  if (config.filter && parentId) endpoint.searchParams.set(`filter[${config.filter}]`, parentId);

  try {
    const response = await fetch(endpoint.toString(), { next: { revalidate: 86400 } });
    if (!response.ok) throw new Error("Location directory unavailable");
    const payload = await response.json();
    let rows = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    if (config.parentType && parentId) rows = rows.filter((item: any) => Array.isArray(item.path) && item.path.some((ancestor: any) => ancestor.type === config.parentType && String(ancestor.id) === parentId));
    const locations = rows.map((item: any) => ({
      id: String(item.id ?? item.attributes?.id ?? ""),
      name: String(item.displayName ?? item.name ?? item.attributes?.displayName ?? item.attributes?.name ?? ""),
    })).filter((item: any) => item.id && item.name);
    return NextResponse.json(locations, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Location directory is temporarily unavailable. You can enter this address manually." }, { status: 502 });
  }
}
