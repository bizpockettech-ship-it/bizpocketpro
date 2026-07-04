import { getCurrency } from "./currency";

export function formatMoney(amount: number | string | null | undefined, currency?: string): string {
  const n = typeof amount === "string" ? Number(amount) : (amount ?? 0);
  const cur = (currency || getCurrency() || "MYR").toUpperCase();
  try {
    return new Intl.NumberFormat("en-MY", {
      style: "currency",
      currency: cur,
      minimumFractionDigits: 2,
    }).format(isFinite(n) ? n : 0);
  } catch {
    return `${cur} ${(isFinite(n) ? n : 0).toFixed(2)}`;
  }
}

export function formatMYR(amount: number | string | null | undefined, currency?: string): string {
  return formatMoney(amount, currency);
}

export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-MY", { day: "2-digit", month: "short", year: "numeric" });
}

export function generateDocNumber(prefix: string, existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, "0");
  return `${prefix}-${year}-${seq}`;
}
