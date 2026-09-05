import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FileText, Trash2, Download, MessageCircle, Search, Mail } from "lucide-react";
import { toast } from "sonner";
import { formatMYR, formatDate, generateDocNumber } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { generateDocumentPdf, fetchPdfContext, shareDocumentViaEmail } from "@/lib/pdf";
import { WhatsappShareDialog, type WhatsappShareRequest } from "@/components/WhatsappShareDialog";
import { PAYMENT_TERM_OPTIONS, buildPaymentSchedule, stripPaymentTermsLine, normalizeDepositPercent } from "@/lib/paymentTerms";

export const Route = createFileRoute("/_authenticated/quotations")({
  component: QuotationsPage,
});

type Item = { service_id?: string; name: string; description?: string; qty: number; unit_price: number; tax: number };

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-accent text-accent-foreground",
  accepted: "bg-success/15 text-success",
  rejected: "bg-destructive/15 text-destructive",
  expired: "bg-warning/15 text-warning",
};

function QuotationsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [waRequest, setWaRequest] = useState<WhatsappShareRequest | null>(null);

  function openWhatsappShare(q: any) {
    setWaRequest({
      type: "QUOTATION",
      clientId: q.client_id,
      amount: Number(q.total),
      buildDocOpts: (business, client) => ({
        type: "QUOTATION", number: q.number, issue_date: q.issue_date,
        business, client, items: (q.items as any) ?? [],
        subtotal: Number(q.subtotal), discount: Number(q.discount), tax: Number(q.tax), total: Number(q.total),
        notes: q.notes, terms: q.terms, status: q.status,
      }),
    });
  }

  const { data: quotations, isLoading } = useQuery({
    queryKey: ["quotations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("quotations")
        .select("*, clients(client_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const query = searchQuery.trim().toLowerCase();
  const filtered = (quotations ?? []).filter((q: any) => {
    const matchesStatus = statusFilter === "all" || q.status === statusFilter;
    const matchesSearch = !query ||
      q.number?.toLowerCase().includes(query) ||
      q.clients?.client_name?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Send professional quotes in seconds."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus />New Quotation</Button></DialogTrigger>
            <NewQuotationDialog onDone={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["quotations"] }); }} />
          </Dialog>
        }
      />

      {!isLoading && quotations && quotations.length > 0 && (
        <div className="grid gap-2 mb-3 sm:flex sm:items-center">
          <div className="relative min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by number or client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 w-full"
            />
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 min-w-0">
            <Label className="text-xs text-muted-foreground shrink-0">Filter</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Show All</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">{filtered.length} of {quotations.length}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !quotations || quotations.length === 0 ? (
        <EmptyState icon={FileText} title="No quotations yet" description="Create your first quotation and convert it into an invoice with one click." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No matching quotations" description="Try a different filter." />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {filtered.map((q: any) => (
            <div key={q.id} className="flex flex-wrap items-center gap-y-2 gap-x-3 justify-between p-4 hover:bg-accent/30">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{q.number}</span>
                  <Badge className={statusColors[q.status]}>{q.status.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{q.clients?.client_name ?? "No client"} · {formatDate(q.issue_date)}</div>
              </div>
              <div className="font-semibold">{formatMYR(q.total)}</div>
              <div className="flex items-center gap-1 flex-wrap w-full sm:w-auto justify-end">
                <Button size="sm" variant="ghost" onClick={() => downloadQuotationPdf(q)}><Download className="size-3" />PDF</Button>
                <Button size="sm" variant="ghost" onClick={() => emailQuotation(q)}><Mail className="size-3" />Email</Button>
                <Button size="sm" variant="ghost" onClick={() => openWhatsappShare(q)}><MessageCircle className="size-3" />WhatsApp</Button>
                {q.status !== "accepted" && (
                  <Button size="sm" onClick={() => convertToInvoice(q, qc)}>Accept &amp; Invoice</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <WhatsappShareDialog open={!!waRequest} onOpenChange={(v) => !v && setWaRequest(null)} request={waRequest} />
    </div>
  );
}

async function downloadQuotationPdf(q: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: q.client_id });
    generateDocumentPdf({
      type: "QUOTATION", number: q.number, issue_date: q.issue_date,
      business, client, items: (q.items as any) ?? [],
      subtotal: Number(q.subtotal), discount: Number(q.discount), tax: Number(q.tax), total: Number(q.total),
      notes: q.notes, terms: q.terms, status: q.status,
    });
  } catch (e: any) { toast.error(e.message ?? "Failed to generate PDF"); }
}

async function emailQuotation(q: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: q.client_id });
    const res = await shareDocumentViaEmail({
      type: "QUOTATION", number: q.number, issue_date: q.issue_date,
      business, client, items: (q.items as any) ?? [],
      subtotal: Number(q.subtotal), discount: Number(q.discount), tax: Number(q.tax), total: Number(q.total),
      notes: q.notes, terms: q.terms, status: q.status,
    }, { amount: Number(q.total) });
    toast.success(
      res.hasRecipient
        ? "Email draft opened with the client's address. Attach the downloaded PDF before sending."
        : "Email draft opened. Add the client's email and attach the downloaded PDF before sending.",
      { duration: 6000 }
    );
  } catch (e: any) { toast.error(e.message ?? "Failed to prepare email"); }
}


async function convertToInvoice(q: any, qc: any) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  const { data: bp } = await supabase.from("business_profiles").select("invoice_prefix").eq("user_id", u.user.id).single();
  const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true });
  const number = generateDocNumber(bp?.invoice_prefix ?? "INV", count ?? 0);
  const issueDate = new Date().toISOString().slice(0, 10);
  const schedule = buildPaymentSchedule(q.payment_terms, Number(q.total) || 0, issueDate);
  const { error } = await supabase.from("invoices").insert({
    user_id: u.user.id, client_id: q.client_id, quotation_id: q.id, number,
    issue_date: issueDate,
    due_date: schedule.dueDate,
    balance_due_date: schedule.balanceDueDate,
    payment_terms: schedule.summary,
    subtotal: q.subtotal, discount: q.discount, tax: q.tax, total: q.total,
    items: q.items, status: "unpaid", notes: q.notes,
    terms: [schedule.summary, stripPaymentTermsLine(q.terms)].filter(Boolean).join("\n") || null,
  });
  if (error) return toast.error(error.message);
  await supabase.from("quotations").update({ status: "accepted" }).eq("id", q.id);
  toast.success(`Invoice ${number} created`);
  qc.invalidateQueries({ queryKey: ["quotations"] });
  qc.invalidateQueries({ queryKey: ["invoices"] });
}


function NewQuotationDialog({ onDone }: { onDone: () => void }) {
  const [clientId, setClientId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("full");
  const [customPercent, setCustomPercent] = useState("30");
  const isCustom = paymentTerms === "custom";
  const effectiveTerms = isCustom ? String(normalizeDepositPercent(customPercent)) : paymentTerms;
  const [discount, setDiscount] = useState("0");
  const [items, setItems] = useState<Item[]>([{ name: "", qty: 1, unit_price: 0, tax: 0 }]);

  const { data: clients } = useQuery({
    queryKey: ["clients", "select"],
    queryFn: async () => (await supabase.from("clients").select("id, client_name").order("client_name")).data ?? [],
  });
  const { data: services } = useQuery({
    queryKey: ["services", "select"],
    queryFn: async () => (await supabase.from("services").select("*").eq("active", true).is("deleted_at", null)).data ?? [],
  });

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
    const tax = items.reduce((s, i) => s + (i.qty * i.unit_price) * (i.tax / 100), 0);
    const total = Math.max(0, subtotal - Number(discount || 0) + tax);
    return { subtotal, tax, total };
  }, [items, discount]);

  const schedule = useMemo(
    () => buildPaymentSchedule(effectiveTerms, totals.total),
    [effectiveTerms, totals.total],
  );

  function updateItem(i: number, patch: Partial<Item>) {
    setItems(prev => prev.map((it, idx) => idx === i ? { ...it, ...patch } : it));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data: bp } = await supabase.from("business_profiles").select("quotation_prefix").eq("user_id", u.user.id).single();
    const { count } = await supabase.from("quotations").select("id", { count: "exact", head: true });
    const number = generateDocNumber(bp?.quotation_prefix ?? "QT", count ?? 0);
    const { error } = await supabase.from("quotations").insert({
      user_id: u.user.id,
      client_id: clientId || null,
      number,
      subtotal: totals.subtotal,
      discount: Number(discount) || 0,
      tax: totals.tax,
      total: totals.total,
      items: items as any,
      notes: notes || null,
      terms: [schedule.summary, terms].filter(Boolean).join("\n") || null,
      payment_terms: effectiveTerms,
      status: "draft",
    });
    if (error) return toast.error(error.message);
    toast.success(`Quotation ${number} created`);
    onDone();
  }

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>New quotation</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-4 max-h-[70vh] overflow-y-auto">
        <div className="space-y-2">
          <Label>Client</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
            <SelectContent>{(clients ?? []).map(c => <SelectItem key={c.id} value={c.id}>{c.client_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between"><Label>Items</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setItems([...items, { name: "", qty: 1, unit_price: 0, tax: 0 }])}><Plus className="size-3" />Add line</Button>
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_70px_100px_70px_auto] gap-2 items-center">
                <Select value={it.service_id ?? ""} onValueChange={(v) => {
                  const s = (services ?? []).find(x => x.id === v);
                  if (s) updateItem(i, { service_id: v, name: s.name, unit_price: Number(s.unit_price), tax: Number(s.default_tax) });
                }}>
                  <SelectTrigger><SelectValue placeholder={it.name || "Pick service or type"} /></SelectTrigger>
                  <SelectContent>{(services ?? []).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="number" min="1" value={it.qty} onChange={e => updateItem(i, { qty: Number(e.target.value) })} />
                <Input type="number" step="0.01" value={it.unit_price} onChange={e => updateItem(i, { unit_price: Number(e.target.value) })} />
                <Input type="number" step="0.01" value={it.tax} onChange={e => updateItem(i, { tax: Number(e.target.value) })} />
                <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Trash2 className="size-4" /></Button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Discount (MYR)</Label><Input type="number" step="0.01" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
          <div className="space-y-2">
            <Label>Payment terms</Label>
            <Select value={paymentTerms} onValueChange={setPaymentTerms}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_TERM_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                <SelectItem value="custom">Custom deposit %</SelectItem>
              </SelectContent>
            </Select>
            {isCustom && (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="1"
                  max="99"
                  value={customPercent}
                  onChange={e => setCustomPercent(e.target.value)}
                  onBlur={() => setCustomPercent(String(normalizeDepositPercent(customPercent)))}
                  className="w-24"
                />
                <span className="text-sm text-muted-foreground">% deposit</span>
              </div>
            )}
            <p className="text-xs text-muted-foreground">{schedule.summary}</p>
          </div>
        </div>

        <div className="bg-muted/40 rounded-xl p-3 text-sm space-y-1">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatMYR(totals.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{formatMYR(Number(discount) || 0)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatMYR(totals.tax)}</span></div>
          <div className="flex justify-between font-semibold text-base pt-1 border-t mt-1"><span>Total</span><span>{formatMYR(totals.total)}</span></div>
        </div>

        <div className="space-y-2"><Label>Notes</Label><Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>
        <div className="space-y-2"><Label>Terms & conditions</Label><Textarea rows={2} value={terms} onChange={e => setTerms(e.target.value)} /></div>
        <DialogFooter><Button type="submit">Create quotation</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
