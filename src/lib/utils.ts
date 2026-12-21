import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export const formatBDT = (n: number) => `৳${n.toLocaleString("en-IN")}`;
export const formatDate = (d: string) =>
  new Date(d.length <= 10 ? `${d}T00:00:00` : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const nightsBetween = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const BDT_PER_USD = 120;
export const bdtToUsdCents = (bdt: number) => Math.round((bdt / BDT_PER_USD) * 100);
