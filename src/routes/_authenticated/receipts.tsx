import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { FileCheck, Download, MessageCircle, Search, Mail } from "lucide-react";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { generateDocumentPdf, fetchPdfContext, shareDocumentViaEmail } from "@/lib/pdf";
import { WhatsappShareDialog, type WhatsappShareRequest } from "@/components/WhatsappShareDialog";

export const Route = createFileRoute("/_authenticated/receipts")({
  component: ReceiptsPage,
});

async function downloadReceiptPdf(r: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: r.client_id });
    generateDocumentPdf({
      type: "RECEIPT", number: r.number, issue_date: r.payment_date,
      business, client,
      amount: Number(r.amount),
      payment_method: r.payment_method,
      reference_number: r.reference_number,
      invoice_number: r.invoices?.number ?? null,
    });
  } catch (e: any) { toast.error(e.message ?? "Failed to generate PDF"); }
}

async function emailReceipt(r: any) {
  try {
    const { business, client } = await fetchPdfContext({ clientId: r.client_id });
    const res = await shareDocumentViaEmail({
      type: "RECEIPT", number: r.number, issue_date: r.payment_date,
      business, client,
      amount: Number(r.amount),
      payment_method: r.payment_method,
      reference_number: r.reference_number,
      invoice_number: r.invoices?.number ?? null,
    }, { amount: Number(r.amount), invoiceNumber: r.invoices?.number ?? null, paymentMethod: r.payment_method });
    toast.success(
      res.hasRecipient
        ? "Email draft opened with the client's address. Attach the downloaded PDF before sending."
        : "Email draft opened. Add the client's email and attach the downloaded PDF before sending.",
      { duration: 6000 }
    );
  } catch (e: any) { toast.error(e.message ?? "Failed to prepare email"); }
}


function ReceiptsPage() {
  const [query, setQuery] = useState("");
  const [waRequest, setWaRequest] = useState<WhatsappShareRequest | null>(null);

  function openWhatsappShare(r: any) {
    setWaRequest({
      type: "RECEIPT",
      clientId: r.client_id,
      amount: Number(r.amount),
      invoiceNumber: r.invoices?.number ?? null,
      paymentMethod: r.payment_method,
      buildDocOpts: (business, client) => ({
        type: "RECEIPT", number: r.number, issue_date: r.payment_date,
        business, client,
        amount: Number(r.amount),
        payment_method: r.payment_method,
        reference_number: r.reference_number,
        invoice_number: r.invoices?.number ?? null,
      }),
    });
  }
  const { data, isLoading } = useQuery({
    queryKey: ["receipts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("receipts")
        .select("*, clients(*), invoices(number)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    if (!data) return data;
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((r: any) =>
      (r.number ?? "").toLowerCase().includes(q) ||
      (r.clients?.client_name ?? "").toLowerCase().includes(q)
    );
  }, [data, query]);

  return (
    <div>
      <PageHeader title="Receipts" description="Auto-generated when payments are recorded." />
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search by client name or receipt number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !filtered || filtered.length === 0 ? (
        <EmptyState icon={FileCheck} title={query ? "No matching receipts" : "No receipts yet"} description={query ? "Try a different client name or receipt number." : "Receipts appear automatically after you record an invoice payment."} />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {filtered.map((r: any) => (
            <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 hover:bg-accent/30 sm:flex sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="font-medium truncate">{r.number}</div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">
                  {r.clients?.client_name ?? "—"} · Invoice {r.invoices?.number ?? "—"} · {formatDate(r.payment_date)}
                </div>
              </div>
              <div className="text-right shrink-0 sm:hidden">
                <div className="font-semibold">{formatMYR(r.amount)}</div>
                <div className="text-[11px] text-muted-foreground">{r.payment_method}</div>
              </div>
              <div className="col-span-2 flex items-center gap-2 flex-wrap sm:gap-3">
                <div className="hidden sm:block text-right">
                  <div className="font-semibold">{formatMYR(r.amount)}</div>
                  <div className="text-[11px] text-muted-foreground">{r.payment_method}</div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => downloadReceiptPdf(r)}><Download className="size-3" />PDF</Button>
                <Button size="sm" variant="ghost" onClick={() => emailReceipt(r)}><Mail className="size-3" />Email</Button>
                <Button size="sm" variant="ghost" onClick={() => openWhatsappShare(r)}><MessageCircle className="size-3" />WhatsApp</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <WhatsappShareDialog open={!!waRequest} onOpenChange={(v) => !v && setWaRequest(null)} request={waRequest} />
    </div>
  );
}
