import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { FileCheck, Download, MessageCircle, Search } from "lucide-react";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { generateDocumentPdf, fetchPdfContext, buildWhatsappShareUrl } from "@/lib/pdf";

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

async function sendReceiptWhatsapp(r: any) {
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
    const url = buildWhatsappShareUrl({ type: "RECEIPT", number: r.number, amount: Number(r.amount), business, client });
    window.open(url, "_blank", "noopener");
    toast.success("PDF downloaded — attach it in the WhatsApp chat that just opened.");
  } catch (e: any) { toast.error(e.message ?? "Failed to share via WhatsApp"); }
}

function ReceiptsPage() {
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

  return (
    <div>
      <PageHeader title="Receipts" description="Auto-generated when payments are recorded." />
      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={FileCheck} title="No receipts yet" description="Receipts appear automatically after you record an invoice payment." />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {data.map((r: any) => (
            <div key={r.id} className="flex items-center justify-between p-4 hover:bg-accent/30">
              <div className="min-w-0">
                <div className="font-medium">{r.number}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {r.clients?.client_name ?? "—"} · Invoice {r.invoices?.number ?? "—"} · {formatDate(r.payment_date)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-semibold">{formatMYR(r.amount)}</div>
                  <div className="text-[11px] text-muted-foreground">{r.payment_method}</div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => downloadReceiptPdf(r)}><Download className="size-3" />PDF</Button>
                <Button size="sm" variant="ghost" onClick={() => sendReceiptWhatsapp(r)}><MessageCircle className="size-3" />WhatsApp</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
