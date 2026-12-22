"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Search, SlidersHorizontal, X, ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { categories, properties as seedProperties, type PropertyRec } from "@/lib/data";
import { fetchProperties, type PropertyQuery } from "@/lib/api";
import PropertyCard from "@/components/PropertyCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LOCATIONS = [...new Set(seedProperties.map((p) => p.location))];
const SORTS = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

function PropertyListInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [results, setResults] = useState<PropertyRec[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "");
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") || "");

  const query: PropertyQuery = useMemo(() => ({
    search: search || undefined, category: category || undefined, location: location || undefined,
    minPrice: minPrice || undefined, maxPrice: maxPrice || undefined, sort: sort || undefined, checkIn: checkIn || undefined, checkOut: checkOut || undefined,
    page: String(page), limit: "9",
  }), [search, category, location, minPrice, maxPrice, sort, page, checkIn, checkOut]);

  // Reflect filters in the URL (shareable, back-button friendly)
  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => { if (v && v !== "1" && k !== "limit") params.set(k, v); });
    const qs = params.toString();
    router.replace(qs ? `/properties?${qs}` : "/properties", { scroll: false });
  }, [query, router]);

  useEffect(() => {
    setLoading(true);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      const res = await fetchProperties(query);
      setResults(res.data); setTotal(res.pagination.total); setPages(res.pagination.pages); setPage(res.pagination.page);
      setLoading(false);
    }, 280);
    return () => { if (debounce.current) clearTimeout(debounce.current); };
  }, [query]);

  const clearAll = () => { setSearch(""); setCategory(""); setLocation(""); setMinPrice(""); setMaxPrice(""); setSort(""); setCheckIn(""); setCheckOut(""); setPage(1); };
  const hasFilters = search || category || location || minPrice || maxPrice || sort || checkIn || checkOut;
  const setFilter = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div className="bg-mist/60 pb-20 pt-28 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-10">
        <header className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">NenyaHome Properties</p>
          <h1 className="mt-2 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">Verified homes, fixed nightly prices</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-neutral-500">Search, filter and sort — every result comes live from the NenyaHome API with the server’s exact pricing.</p>
        </header>

        {checkIn && checkOut && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[20px] bg-ink px-4 py-3.5 text-white shadow-soft" role="status">
            <CalendarDays className="h-5 w-5 text-skyframe" aria-hidden />
            <p className="text-sm font-semibold">
              Available{" "}
              <strong>{new Date(`${checkIn}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" })}</strong>
              {" → "}
              <strong>{new Date(`${checkOut}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" })}</strong>
              {" · "}{Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000)} night(s) — overlaps removed by the server
            </p>
            <button
              type="button"
              onClick={() => setFilter(() => { setCheckIn(""); setCheckOut(""); })}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-bold transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-skyframe"
            >
              <X className="h-4 w-4" aria-hidden /> Clear dates
            </button>
          </div>
        )}

        {/* Filters */}
        <form className="sticky top-24 z-30 mt-8 rounded-[28px] bg-white p-4 shadow-soft ring-1 ring-black/5 sm:p-5" onSubmit={(e) => e.preventDefault()} aria-label="Property filters">
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex items-center gap-2 text-sm font-bold text-ink"><SlidersHorizontal className="h-4 w-4 text-wood" /> Filters</p>
            <label className="relative min-w-[200px] flex-1">
              <span className="sr-only">Search by name or keyword</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input value={search} onChange={(e) => setFilter(() => setSearch(e.target.value))} placeholder="Search by home name, area or keyword…" className="h-11 w-full rounded-full border border-neutral-200 bg-mist/50 py-2.5 pl-11 pr-4 text-sm focus:border-wood focus:bg-white" />
            </label>
            <label>
              <span className="sr-only">Category</span>
              <select value={category} onChange={(e) => setFilter(() => setCategory(e.target.value))} className="field w-auto py-2.5">
                <option value="">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Location</span>
              <select value={location} onChange={(e) => setFilter(() => setLocation(e.target.value))} className="field w-auto py-2.5">
                <option value="">All locations</option>
                {LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => setFilter(() => setSort(e.target.value))} className="field w-auto py-2.5">
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[13px] font-semibold text-neutral-600">Price (BDT/night)
              <input type="number" min={0} inputMode="numeric" value={minPrice} onChange={(e) => setFilter(() => setMinPrice(e.target.value))} placeholder="Min" className="field w-28 py-2" aria-label="Minimum price per night in BDT" />
              <span aria-hidden>–</span>
              <input type="number" min={0} inputMode="numeric" value={maxPrice} onChange={(e) => setFilter(() => setMaxPrice(e.target.value))} placeholder="Max" className="field w-28 py-2" aria-label="Maximum price per night in BDT" />
            </label>
            {hasFilters && (
              <button type="button" onClick={clearAll} className="inline-flex items-center gap-1.5 rounded-full bg-mist px-4 py-2 text-[13px] font-bold text-ink transition hover:bg-ink hover:text-white">
                <X className="h-4 w-4" /> Clear filters
              </button>
            )}
            <p className="ml-auto text-sm font-semibold text-neutral-500" aria-live="polite">
              {loading ? "Searching…" : <><strong className="text-ink">{total}</strong> home(s) found</>}
            </p>
          </div>
        </form>

        {/* Results */}
        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading properties">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="overflow-hidden rounded-[28px] bg-white shadow-soft">
                <div className="aspect-[4/3] animate-pulse bg-mist" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-mist" />
                  <div className="h-3 w-full animate-pulse rounded-full bg-mist" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-mist" />
                  <div className="h-11 animate-pulse rounded-full bg-mist" />
                </div>
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="mx-auto mt-14 max-w-lg rounded-[28px] bg-white p-10 text-center shadow-soft">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mist"><SearchX className="h-7 w-7 text-wood" /></span>
            <h2 className="mt-4 text-xl font-bold text-ink">No homes match those filters</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">Try widening your price range, clearing the location, or let NenyaHome Assistant find the closest real match.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button variant="wood" onClick={clearAll}>Clear all filters</Button>
              <Button asChild variant="outline"><a href="/properties">Reset search</a></Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
            {pages > 1 && (
              <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Properties pagination">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-soft transition enabled:hover:bg-ink enabled:hover:text-white disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" onClick={() => setPage(n)} aria-current={page === n ? "page" : undefined} className={cn("h-11 w-11 rounded-full text-sm font-bold shadow-soft transition", page === n ? "bg-ink text-white" : "bg-white text-ink hover:bg-skyframe")}>{n}</button>
                ))}
                <button type="button" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))} aria-label="Next page" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-soft transition enabled:hover:bg-ink enabled:hover:text-white disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  return (
    <Suspense fallback={<div className="bg-mist/60 px-4 pb-20 pt-36 text-center"><p className="text-sm font-semibold text-neutral-500">Loading homes…</p></div>}>
      <PropertyListInner />
    </Suspense>
  );
}
