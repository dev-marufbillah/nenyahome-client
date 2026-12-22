import { properties as seedProperties, reviews as seedReviews, seedBookings, type PropertyRec } from "./data";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
export const apiBase = API_BASE;

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nh-token");
}

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}, timeoutMs = 30000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || (json && json.success === false)) {
      throw new Error((json as { message?: string }).message || `Request failed (${res.status})`);
    }
    return ((json as { data?: T }).data ?? json) as T;
  } finally { clearTimeout(t); }
}

/** Server-side fetch (RSC) with seed fallback. */
export async function serverFetch<T>(path: string, fallback: T): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  try {
    const res = await fetch(`${base}${path}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) return fallback;
    const json = await res.json();
    return (json.data ?? fallback) as T;
  } catch { return fallback; }
}

export interface PropertyQuery { search?: string; category?: string; location?: string; minPrice?: string; maxPrice?: string; sort?: string; page?: string; limit?: string; featured?: string; checkIn?: string; checkOut?: string }

export function queryPropertiesLocal(q: PropertyQuery, source: PropertyRec[] = seedProperties) {
  let list = source.filter((p) => p.isPublished && !p.isArchived);
  if (q.featured === "true") list = list.filter((p) => p.featured);
  if (q.search) { const s = q.search.toLowerCase(); list = list.filter((p) => `${p.name} ${p.location} ${p.description}`.toLowerCase().includes(s)); }
  if (q.category) { const catQ = q.category; list = list.filter((p) => p.categoryId === catQ || p.category?.toLowerCase() === catQ.toLowerCase()); }
  if (q.location) list = list.filter((p) => p.location.toLowerCase().includes(q.location!.toLowerCase()));
  if (q.minPrice) list = list.filter((p) => p.pricePerNight >= Number(q.minPrice));
  if (q.checkIn && q.checkOut) {
    const nights = Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000);
    if (nights > 0) {
      const blocking = new Set(["confirmed", "preparation", "in_progress"]);
      list = list.filter((p) =>
        nights >= (p.minNights || 1) &&
        !(p.blockedDates || []).some((d) => d >= q.checkIn! && d < q.checkOut!) &&
        !seedBookings.some((b) => b.propertyId === p.id && (blocking.has(b.status) || (b.purpose === "blocked" && b.status !== "cancelled" && b.status !== "rejected")) && b.checkIn < q.checkOut! && b.checkOut > q.checkIn!),
      );
    }
  }
  if (q.maxPrice) list = list.filter((p) => p.pricePerNight <= Number(q.maxPrice));
  if (q.sort === "price-asc") list = [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
  if (q.sort === "price-desc") list = [...list].sort((a, b) => b.pricePerNight - a.pricePerNight);
  const total = list.length;
  const page = Math.max(1, Number(q.page || 1));
  const limit = Math.min(24, Math.max(1, Number(q.limit || 9)));
  const enriched = list.map((p) => {
    const rs = seedReviews.filter((r) => r.propertyId === p.id);
    return { ...p, reviewCount: rs.length, avgRating: rs.length ? Math.round((rs.reduce((a, r) => a + r.rating, 0) / rs.length) * 10) / 10 : p.avgRating || 0 };
  });
  return { data: enriched.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function fetchProperties(q: PropertyQuery): Promise<{ data: PropertyRec[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
  const params = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]);
  try {
    const res = await apiFetch<{ data: PropertyRec[]; pagination: { page: number; limit: number; total: number; pages: number } }>(`/api/properties?${params.toString()}`);
    if (res?.data) return res;
    throw new Error("bad shape");
  } catch { return queryPropertiesLocal(q); }
}

export function getPropertyLocal(id: string): PropertyRec | undefined {
  return seedProperties.find((p) => p.id === id || p.slug === id);
}

/* ---------- NenyaHome Assistant fallback (mirrors server rules) ---------- */
export interface AssistantReply { reply: string; matches: PropertyRec[]; source: string }
export function askAssistantLocal(message: string): AssistantReply {
  const lower = message.toLowerCase();
  const guestsM = lower.match(/(?:family of|for|guests?[:\s]*|people[:\s]*)\s*(\d{1,2})\b/);
  const guests = guestsM ? Number(guestsM[1]) : null;
  const nightsM = lower.match(/(\d{1,3})\s*nights?/);
  const nights = nightsM ? Number(nightsM[1]) : null;
  const money = lower.match(/[\d,]{3,}/);
  let perNight: number | null = null, budget: number | null = null;
  if (money) { const amt = Number(money[0].replace(/,/g, "")); if (/per night|each night|a night/.test(lower)) perNight = amt; else { budget = amt; perNight = nights ? Math.floor(amt / nights) : amt; } }
  const locations = [...new Set(seedProperties.map((p) => p.location.split(",")[0]))];
  const loc = locations.find((l) => lower.includes(l.toLowerCase())) || null;
  const matches = seedProperties.filter((p) => p.isPublished)
    .filter((p) => (guests ? p.maxGuests >= guests : true))
    .filter((p) => (perNight ? p.pricePerNight <= perNight : true))
    .filter((p) => (nights ? p.minNights <= nights : true))
    .filter((p) => (loc ? p.location.toLowerCase().includes(loc.toLowerCase()) : true))
    .sort((a, b) => a.pricePerNight - b.pricePerNight);
  if (matches.length) {
    const list = matches.slice(0, 3).map((p) => `• ${p.name} — ${p.location}, ৳${p.pricePerNight.toLocaleString()} BDT/night, sleeps ${p.maxGuests}. /properties/${p.id}`).join("\n");
    return { reply: `I searched our live published homes. Real matches:\n${list}\nFixed pricing — total = nightly × nights, payment only after your stay. Want me to open one?`, matches, source: "local-rules" };
  }
  const cheapest = [...seedProperties].sort((a, b) => a.pricePerNight - b.pricePerNight)[0];
  return { reply: `No published NenyaHome matches that exactly — I won't invent one. Closest real option: ${cheapest.name}, ${cheapest.location}, ৳${cheapest.pricePerNight.toLocaleString()}/night. /properties/${cheapest.id}`, matches: [], source: "local-rules" };
}

export async function askAssistant(message: string): Promise<AssistantReply> {
  try {
    const data = await apiFetch<AssistantReply>("/api/ai/chat", { method: "POST", body: JSON.stringify({ message }) });
    if (data?.reply) return data;
    throw new Error("bad shape");
  } catch { return askAssistantLocal(message); }
}
