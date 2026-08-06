import { formatDate, formatMoney } from "@/lib/format";
import { getPaymentTerm } from "@/lib/paymentTerms";

export type ReminderKind = "deposit" | "balance" | "full";
export type ReminderState = "overdue" | "today" | "soon" | "upcoming";

export interface ReminderItem {
  key: string;
  invoiceId: string;
  number: string;
  clientId: string | null;
  clientName: string;
  kind: ReminderKind;
  label: string;
  dueDate: string;
  amount: number;
  daysUntil: number;
  state: ReminderState;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysUntil(dateStr: string): number {
  const due = new Date(dateStr);
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - startOfToday().getTime()) / 86400000);
}

function stateFor(days: number, soonWindow: number): ReminderState {
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  return days <= soonWindow ? "soon" : "upcoming";
}

/** Builds the reminder queue from invoices (with optional joined quotation payment terms). */
export function buildReminderQueue(invoices: any[], soonWindow = 7): ReminderItem[] {
  const out: ReminderItem[] = [];

  for (const inv of invoices ?? []) {
    if (inv.status === "paid" || inv.status === "draft") continue;
    const total = Number(inv.total) || 0;
    const paid = Number(inv.amount_paid) || 0;
    if (total - paid <= 0.005) continue;

    const clientName = inv.clients?.client_name ?? "Client";
    const base = {
      invoiceId: inv.id as string,
      number: inv.number as string,
      clientId: (inv.client_id ?? null) as string | null,
      clientName,
    };

    const termValue = inv.quotations?.payment_terms ?? null;
    const term = getPaymentTerm(termValue);
    const hasSplit = Boolean(inv.balance_due_date) && term.depositRatio < 1;

    if (hasSplit) {
      const depositAmount = Math.round(total * term.depositRatio * 100) / 100;
      const depositOutstanding = Math.max(0, Math.round((depositAmount - paid) * 100) / 100);
      const balanceOutstanding = Math.max(0, Math.round((total - Math.max(paid, depositAmount)) * 100) / 100);

      if (depositOutstanding > 0.005 && inv.due_date) {
        const d = daysUntil(inv.due_date);
        out.push({
          ...base,
          key: `${inv.id}:deposit`,
          kind: "deposit",
          label: `${Math.round(term.depositRatio * 100)}% deposit`,
          dueDate: inv.due_date,
          amount: depositOutstanding,
          daysUntil: d,
          state: stateFor(d, soonWindow),
        });
      }
      if (balanceOutstanding > 0.005) {
        const d = daysUntil(inv.balance_due_date);
        out.push({
          ...base,
          key: `${inv.id}:balance`,
          kind: "balance",
          label: "Remaining balance",
          dueDate: inv.balance_due_date,
          amount: balanceOutstanding,
          daysUntil: d,
          state: stateFor(d, soonWindow),
        });
      }
      continue;
    }

    if (inv.due_date) {
      const d = daysUntil(inv.due_date);
      out.push({
        ...base,
        key: `${inv.id}:full`,
        kind: "full",
        label: "Payment",
        dueDate: inv.due_date,
        amount: Math.round((total - paid) * 100) / 100,
        daysUntil: d,
        state: stateFor(d, soonWindow),
      });
    }
  }

  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export const DEFAULT_REMINDER_TEMPLATE =
  "Hi {contact_person},\n\nA friendly reminder that the {portion} of {amount} for invoice {number} is {due_phrase} ({due_date}).\n\nPlease let us know once payment has been made.\n\nThank you,\n{business_name}";

export function duePhrase(item: ReminderItem): string {
  if (item.daysUntil < 0) return `overdue by ${Math.abs(item.daysUntil)} day${Math.abs(item.daysUntil) === 1 ? "" : "s"}`;
  if (item.daysUntil === 0) return "due today";
  if (item.daysUntil === 1) return "due tomorrow";
  return `due in ${item.daysUntil} days`;
}

export function renderReminderMessage(
  template: string,
  item: ReminderItem,
  business: any,
  client: any,
): string {
  const cur: string = business?.currency || "MYR";
  const contact = client?.contact_person || client?.client_name || item.clientName || "there";
  const map: Record<string, string> = {
    "{contact_person}": contact,
    "{client_name}": client?.client_name || item.clientName,
    "{business_name}": business?.business_name || "us",
    "{number}": item.number,
    "{portion}": item.label.toLowerCase(),
    "{amount}": formatMoney(item.amount, cur),
    "{due_date}": formatDate(item.dueDate),
    "{due_phrase}": duePhrase(item),
  };
  return Object.entries(map).reduce((s, [k, v]) => s.split(k).join(v), template);
}

export function reminderWhatsappUrl(phone: string | null | undefined, message: string): string {
  let s = (phone ?? "").replace(/[^\d+]/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("00")) s = s.slice(2);
  if (s.startsWith("0")) s = "60" + s.slice(1);
  const text = encodeURIComponent(message);
  return s ? `https://wa.me/${s}?text=${text}` : `https://wa.me/?text=${text}`;
}

/* ---- local "already reminded" log ---- */
const LOG_KEY = "bizpocket.reminders.sent";

type SentLog = Record<string, string>; // key -> ISO timestamp

export function readSentLog(): SentLog {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "{}") as SentLog;
  } catch {
    return {};
  }
}

export function markReminderSent(key: string): SentLog {
  const log = readSentLog();
  log[key] = new Date().toISOString();
  try { window.localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch { /* ignore */ }
  return { ...log };
}

export function clearReminderSent(key: string): SentLog {
  const log = readSentLog();
  delete log[key];
  try { window.localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch { /* ignore */ }
  return { ...log };
}
