import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { FileCheck } from "lucide-react";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/receipts")({
  component: ReceiptsPage,
});

function ReceiptsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["receipts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("receipts")
        .select("*, clients(client_name), invoices(number)")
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
              <div className="text-right">
                <div className="font-semibold">{formatMYR(r.amount)}</div>
                <div className="text-[11px] text-muted-foreground">{r.payment_method}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
