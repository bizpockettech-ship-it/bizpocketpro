import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Receipt, Plus, DollarSign, Download, MessageCircle, Search, Mail } from "lucide-react";
import { toast } from "sonner";
import { formatMYR, formatDate, generateDocNumber } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { generateDocumentPdf, fetchPdfContext, shareDocumentViaEmail } from "@/lib/pdf";
import { WhatsappShareDialog, type WhatsappShareRequest } from "@/components/WhatsappShareDialog";

export const Route = createFileRoute("/_authenticated/invoices")({
  component: InvoicesPage,
});

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  unpaid: "bg-warning/15 text-warning",
  partial: "bg-accent text-accent-foreground",
  paid: "bg-success/15 text-success",
  overdue: "bg-destructive/15 text-destructive",
};

function InvoicesPage() {
  const qc = useQueryClient();
  const [paying, setPaying] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [waRequest, setWaRequest] = useState<WhatsappShareRequest | null>(null);

  function openWhatsappShare(inv: any) {
    setWaRequest({
      type: "INVOICE",
      clientId: inv.client_id,
      amount: Number(inv.total),
      dueDate: inv.due_date,
      buildDocOpts: (business, client) => ({
        type: "INVOICE", number: inv.number, issue_date: inv.issue_date, due_date: inv.due_date, balance_due_date: inv.balance_due_date,
        business, client, items: (inv.items as any) ?? [],
        subtotal: Number(inv.subtotal), discount: Number(inv.discount), tax: Number(inv.tax), total: Number(inv.total),
        amount_paid: Number(inv.amount_paid), notes: inv.notes, terms: inv.terms, status: inv.status,
      }),
    });
  }


  const { data, isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices")
        .select("*, clients(client_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const query = searchQuery.trim().toLowerCase();
  const filtered = (data ?? []).filter((inv: any) => {
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    const matchesSearch = !query ||
      inv.number?.toLowerCase().includes(query) ||
      inv.clients?.client_name?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Get paid faster."
        action={<Button asChild variant="outline"><a href="/quotations"><Plus />From Quotation</a></Button>}
      />

      {!isLoading && data && data.length > 0 && (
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
                <SelectItem value="unpaid">Unpaid</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">{filtered.length} of {data.length}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={Receipt} title="No invoices yet" description="Create a quotation and convert it to an invoice." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Receipt} title="No matching invoices" description="Try a different filter." />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {filtered.map((inv: any) => {
            const outstanding = Math.max(0, Number(inv.total) - Number(inv.amount_paid));
            return (
              <div key={inv.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 hover:bg-accent/30 sm:flex sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{inv.number}</span>
                    <Badge className={statusColors[inv.status]}>{inv.status.toUpperCase()}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">{inv.clients?.client_name ?? "No client"} · {inv.balance_due_date ? "Deposit due" : "Due"} {formatDate(inv.due_date) || "—"}</div>
                  {inv.balance_due_date && <div className="text-[11px] text-muted-foreground truncate">Balance due {formatDate(inv.balance_due_date)}</div>}
                </div>
                <div className="text-right shrink-0 sm:hidden">
                  <div className="font-semibold">{formatMYR(inv.total)}</div>
                  {outstanding > 0 && <div className="text-[11px] text-warning">Outstanding {formatMYR(outstanding)}</div>}
                </div>
                <div className="col-span-2 flex items-center gap-2 flex-wrap sm:gap-3">
                  <div className="hidden sm:block text-right">
                    <div className="font-semibold">{formatMYR(inv.total)}</div>
                    {outstanding > 0 && <div className="text-[11px] text-warning">Outstanding {formatMYR(outstanding)}</div>}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => downloadInvoicePdf(inv)}><Download className="size-3" />PDF</Button>
                  <Button size="sm" variant="ghost" onClick={() => emailInvoice(inv)}><Mail className="size-3" />Email</Button>
                  <Button size="sm" variant="ghost" onClick={() => openWhatsappShare(inv)}><MessageCircle className="size-3" />WhatsApp</Button>
                  {inv.status !== "paid" && (
                    <Button size="sm" onClick={() => setPaying(inv)}><DollarSign className="size-3" />Receive</Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {paying && <PaymentDialog invoice={paying} onClose={() => setPaying(null)} onDone={() => { setPaying(null); qc.invalidateQueries({ queryKey: ["invoices"] }); qc.invalidateQueries({ queryKey: ["receipts"] }); }} />}
      <WhatsappShareDialog open={!!waRequest} onOpenChange={(v) => !v && setWaRequest(null)} request={waRequest} />
    </div>
  );
}

async function downloadInvoicePdf(inv: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: inv.client_id });
    generateDocumentPdf({
      type: "INVOICE", number: inv.number, issue_date: inv.issue_date, due_date: inv.due_date, balance_due_date: inv.balance_due_date,
      business, client, items: (inv.items as any) ?? [],
      subtotal: Number(inv.subtotal), discount: Number(inv.discount), tax: Number(inv.tax), total: Number(inv.total),
      amount_paid: Number(inv.amount_paid), notes: inv.notes, terms: inv.terms, status: inv.status,
    });
  } catch (e: any) { toast.error(e.message ?? "Failed to generate PDF"); }
}

async function emailInvoice(inv: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: inv.client_id });
    const res = await shareDocumentViaEmail({
      type: "INVOICE", number: inv.number, issue_date: inv.issue_date, due_date: inv.due_date, balance_due_date: inv.balance_due_date,
      business, client, items: (inv.items as any) ?? [],
      subtotal: Number(inv.subtotal), discount: Number(inv.discount), tax: Number(inv.tax), total: Number(inv.total),
      amount_paid: Number(inv.amount_paid), notes: inv.notes, terms: inv.terms, status: inv.status,
    }, { amount: Number(inv.total), dueDate: inv.due_date });
    toast.success(
      res.hasRecipient
        ? "Email draft opened with the client's address. Attach the downloaded PDF before sending."
        : "Email draft opened. Add the client's email and attach the downloaded PDF before sending.",
      { duration: 6000 }
    );
  } catch (e: any) { toast.error(e.message ?? "Failed to prepare email"); }
}



function PaymentDialog({ invoice, onClose, onDone }: { invoice: any; onClose: () => void; onDone: () => void }) {
  const outstanding = Math.max(0, Number(invoice.total) - Number(invoice.amount_paid));
  const [amount, setAmount] = useState(String(outstanding));
  const [method, setMethod] = useState("Bank Transfer");
  const [ref, setRef] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const amt = Number(amount);
    const newPaid = Number(invoice.amount_paid) + amt;
    const newStatus = newPaid >= Number(invoice.total) ? "paid" : "partial";

    const { data: bp } = await supabase.from("business_profiles").select("receipt_prefix").eq("user_id", u.user.id).single();
    const { count } = await supabase.from("receipts").select("id", { count: "exact", head: true });
    const number = generateDocNumber(bp?.receipt_prefix ?? "RCP", count ?? 0);

    const { error: rcpErr } = await supabase.from("receipts").insert({
      user_id: u.user.id, invoice_id: invoice.id, client_id: invoice.client_id,
      number, amount: amt, payment_method: method, reference_number: ref || null,
    });
    if (rcpErr) return toast.error(rcpErr.message);
    const { error: invErr } = await supabase.from("invoices").update({ amount_paid: newPaid, status: newStatus }).eq("id", invoice.id);
    if (invErr) return toast.error(invErr.message);
    toast.success(`Receipt ${number} issued`);
    onDone();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Receive payment — {invoice.number}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="bg-muted/40 rounded-xl p-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Invoice total</span><span>{formatMYR(invoice.total)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Already paid</span><span>{formatMYR(invoice.amount_paid)}</span></div>
            <div className="flex justify-between font-medium pt-1 border-t mt-1"><span>Outstanding</span><span>{formatMYR(outstanding)}</span></div>
          </div>
          <div className="space-y-2"><Label>Amount (MYR)</Label><Input required type="number" step="0.01" max={outstanding} value={amount} onChange={e => setAmount(e.target.value)} /></div>
          <div className="space-y-2"><Label>Payment method</Label><Input value={method} onChange={e => setMethod(e.target.value)} /></div>
          <div className="space-y-2"><Label>Reference number</Label><Input value={ref} onChange={e => setRef(e.target.value)} /></div>
          <DialogFooter><Button type="submit">Record payment</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
