import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BellRing, MessageCircle, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { formatMYR, formatDate } from "@/lib/format";
import { fetchPdfContext } from "@/lib/pdf";
import {
  buildReminderQueue, duePhrase, renderReminderMessage, reminderWhatsappUrl,
  DEFAULT_REMINDER_TEMPLATE, readSentLog, markReminderSent, clearReminderSent,
  type ReminderItem,
} from "@/lib/reminders";

export const Route = createFileRoute("/_authenticated/reminders")({
  head: () => ({
    meta: [
      { title: "Payment Reminders | BizPocket" },
      { name: "description", content: "Track upcoming and overdue deposit and balance due dates, and send WhatsApp payment reminders to clients in one tap." },
      { property: "og:title", content: "Payment Reminders | BizPocket" },
      { property: "og:description", content: "Never chase late payments again — BizPocket queues every deposit and balance due date for one-tap WhatsApp reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RemindersPage,
});

const stateStyles: Record<string, string> = {
  overdue: "bg-destructive/15 text-destructive",
  today: "bg-warning/15 text-warning",
  soon: "bg-accent text-accent-foreground",
  upcoming: "bg-muted text-muted-foreground",
};

function RemindersPage() {
  const [filter, setFilter] = useState<"action" | "overdue" | "soon" | "all">("action");
  const [sentLog, setSentLog] = useState<Record<string, string>>({});
  const [active, setActive] = useState<ReminderItem | null>(null);
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState(false);

  useEffect(() => { setSentLog(readSentLog()); }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["reminders", "invoices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices")
        .select("*, clients(client_name, phone), quotations(payment_terms)")
        .order("due_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const queue = useMemo(() => buildReminderQueue(data ?? []), [data]);

  const counts = useMemo(() => ({
    overdue: queue.filter(i => i.state === "overdue").length,
    soon: queue.filter(i => i.state === "soon" || i.state === "today").length,
  }), [queue]);

  const items = queue.filter(i => {
    if (filter === "all") return true;
    if (filter === "overdue") return i.state === "overdue";
    if (filter === "soon") return i.state === "soon" || i.state === "today";
    return i.state !== "upcoming"; // action needed
  });

  async function openReminder(item: ReminderItem) {
    setActive(item);
    setMessage("");
    setPhone(null);
    setLoadingMsg(true);
    const { business, client } = await fetchPdfContext({ clientId: item.clientId });
    setPhone(client?.phone ?? null);
    setMessage(renderReminderMessage(DEFAULT_REMINDER_TEMPLATE, item, business, client));
    setLoadingMsg(false);
  }

  function send() {
    if (!active) return;
    window.open(reminderWhatsappUrl(phone, message), "_blank", "noopener");
    setSentLog(markReminderSent(active.key));
    toast.success(phone ? "WhatsApp opened with your reminder" : "WhatsApp opened — pick the client chat");
    setActive(null);
  }

  return (
    <div>
      <PageHeader
        title="Payment reminders"
        description="Upcoming and overdue deposit and balance due dates, ready to send on WhatsApp."
      />

      {!isLoading && queue.length > 0 && (
        <div className="grid gap-2 mb-4 sm:flex sm:items-center sm:justify-between">
          <div className="flex gap-2 text-xs">
            <span className="rounded-lg bg-destructive/10 text-destructive px-2.5 py-1.5 font-medium">{counts.overdue} overdue</span>
            <span className="rounded-lg bg-warning/10 text-warning px-2.5 py-1.5 font-medium">{counts.soon} due soon</span>
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="action">Needs action</SelectItem>
              <SelectItem value="overdue">Overdue only</SelectItem>
              <SelectItem value="soon">Due soon</SelectItem>
              <SelectItem value="all">All scheduled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title={queue.length === 0 ? "Nothing to chase" : "All clear here"}
          description={queue.length === 0
            ? "Reminders appear automatically once you have unpaid invoices with deposit or balance due dates."
            : "No reminders match this filter. Switch to All scheduled to see everything upcoming."}
        />
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const sentAt = sentLog[item.key];
            return (
              <div key={item.key} className="rounded-xl border bg-card p-3 sm:p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium truncate">{item.clientName}</span>
                      <Badge variant="secondary" className={stateStyles[item.state]}>
                        {duePhrase(item).toUpperCase()}
                      </Badge>
                      {sentAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <CheckCircle2 className="size-3 text-success" />Reminded {formatDate(sentAt)}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 truncate">
                      {item.number} · {item.label} · due {formatDate(item.dueDate)}
                    </div>
                    <div className="text-lg font-semibold mt-1 break-all">{formatMYR(item.amount)}</div>
                  </div>
                  <div className="flex gap-2 sm:justify-end">
                    <Button size="sm" onClick={() => openReminder(item)} className="flex-1 sm:flex-none">
                      <MessageCircle className="size-4" />Remind
                    </Button>
                    {sentAt && (
                      <Button size="sm" variant="ghost" onClick={() => setSentLog(clearReminderSent(item.key))} title="Clear reminded mark">
                        <RotateCcw className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send payment reminder</DialogTitle>
            <DialogDescription>
              {active ? `${active.label} of ${formatMYR(active.amount)} for ${active.number}, ${duePhrase(active)}.` : ""}
              {phone ? "" : " No phone number saved for this client — you'll pick the chat in WhatsApp."}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={9}
            value={loadingMsg ? "Loading…" : message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loadingMsg}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setActive(null)}>Cancel</Button>
            <Button onClick={send} disabled={loadingMsg || !message.trim()}>
              <MessageCircle className="size-4" />Open WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
