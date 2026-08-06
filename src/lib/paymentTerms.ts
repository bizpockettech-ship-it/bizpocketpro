import { formatMYR, formatDate } from "@/lib/format";

export type PaymentTermValue = string;

/** Days after issue date each portion becomes due. */
export const DEPOSIT_DUE_DAYS = 7;
export const BALANCE_DUE_DAYS = 30;
export const FULL_DUE_DAYS = 14;

export function addDays(date: Date | string, days: number): string {
  const d = typeof date === "string" ? new Date(date) : new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const PAYMENT_TERM_OPTIONS: { value: PaymentTermValue; label: string; depositRatio: number }[] = [
  { value: "full", label: "Full payment", depositRatio: 1 },
  { value: "50", label: "50% deposit", depositRatio: 0.5 },
  { value: "25", label: "25% deposit", depositRatio: 0.25 },
];

/** Clamps a free-form percentage input to a sane 1-99 deposit range. */
export function normalizeDepositPercent(input: string | number): number {
  const n = Math.round(Number(input));
  if (!Number.isFinite(n)) return 50;
  return Math.min(99, Math.max(1, n));
}

export function getPaymentTerm(value?: string | null) {
  const preset = PAYMENT_TERM_OPTIONS.find(o => o.value === value);
  if (preset) return preset;
  const pct = Number(value);
  if (Number.isFinite(pct) && pct > 0 && pct < 100) {
    const p = normalizeDepositPercent(pct);
    return { value: String(p), label: `${p}% deposit`, depositRatio: p / 100 };
  }
  return PAYMENT_TERM_OPTIONS[0];
}

export type PaymentSchedule = {
  value: PaymentTermValue;
  label: string;
  depositAmount: number;
  balanceAmount: number;
  dueDate: string;
  balanceDueDate: string | null;
  summary: string;
};

/** Computes the due dates + wording for a payment term, relative to an issue date. */
export function buildPaymentSchedule(
  termValue: string | null | undefined,
  total: number,
  issueDate: Date | string = new Date(),
): PaymentSchedule {
  const term = getPaymentTerm(termValue);
  const depositAmount = Math.round(total * term.depositRatio * 100) / 100;
  const balanceAmount = Math.round((total - depositAmount) * 100) / 100;

  if (term.value === "full") {
    const dueDate = addDays(issueDate, FULL_DUE_DAYS);
    return {
      value: term.value,
      label: term.label,
      depositAmount,
      balanceAmount: 0,
      dueDate,
      balanceDueDate: null,
      summary: `Payment terms: Full payment of ${formatMYR(total)} due by ${formatDate(dueDate)}.`,
    };
  }

  const dueDate = addDays(issueDate, DEPOSIT_DUE_DAYS);
  const balanceDueDate = addDays(issueDate, BALANCE_DUE_DAYS);
  const pct = `${Math.round(term.depositRatio * 100)}%`;
  return {
    value: term.value,
    label: term.label,
    depositAmount,
    balanceAmount,
    dueDate,
    balanceDueDate,
    summary:
      `Payment terms: ${pct} deposit of ${formatMYR(depositAmount)} due by ${formatDate(dueDate)}; ` +
      `remaining balance of ${formatMYR(balanceAmount)} due by ${formatDate(balanceDueDate)}.`,
  };
}

/** Removes any previously generated "Payment terms: ..." line from free-text terms. */
export function stripPaymentTermsLine(terms?: string | null): string {
  return (terms ?? "")
    .split("\n")
    .filter(l => !l.trim().toLowerCase().startsWith("payment terms:"))
    .join("\n")
    .trim();
}
