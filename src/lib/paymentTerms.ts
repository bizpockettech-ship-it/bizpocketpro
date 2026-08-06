import { formatMYR, formatDate } from "@/lib/format";

export type PaymentTermValue = "full" | "50" | "25";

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

export function getPaymentTerm(value?: string | null) {
  return PAYMENT_TERM_OPTIONS.find(o => o.value === value) ?? PAYMENT_TERM_OPTIONS[0];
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
  const pct = term.value === "50" ? "50%" : "25%";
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
