import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { formatMYR } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const [rcp, exp] = await Promise.all([
        supabase.from("receipts").select("payment_date, amount"),
        supabase.from("expenses").select("expense_date, amount"),
      ]);
      const months: Record<string, { month: string; revenue: number; expenses: number }> = {};
      const monthKey = (d: string) => d?.slice(0, 7);
      (rcp.data ?? []).forEach((r: any) => {
        const k = monthKey(r.payment_date); if (!k) return;
        months[k] ??= { month: k, revenue: 0, expenses: 0 };
        months[k].revenue += Number(r.amount ?? 0);
      });
      const monthKey = (d: string) => d?.slice(0, 7);
      (inv.data ?? []).forEach((i: any) => {
        const k = monthKey(i.issue_date); if (!k) return;
        months[k] ??= { month: k, revenue: 0, expenses: 0 };
        months[k].revenue += Number(i.amount_paid ?? 0);
      });
      (exp.data ?? []).forEach((e: any) => {
        const k = monthKey(e.expense_date); if (!k) return;
        months[k] ??= { month: k, revenue: 0, expenses: 0 };
        months[k].expenses += Number(e.amount ?? 0);
      });
      const series = Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
      const totalRevenue = series.reduce((s, x) => s + x.revenue, 0);
      const totalExpenses = series.reduce((s, x) => s + x.expenses, 0);
      return { series, totalRevenue, totalExpenses, profit: totalRevenue - totalExpenses };
    },
  });

  return (
    <div>
      <PageHeader title="Reports" description="Last 6 months." />
      {isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card label="Revenue" value={formatMYR(data?.totalRevenue ?? 0)} tone="text-success" />
            <Card label="Expenses" value={formatMYR(data?.totalExpenses ?? 0)} tone="text-destructive" />
            <Card label="Profit" value={formatMYR(data?.profit ?? 0)} tone={(data?.profit ?? 0) >= 0 ? "text-success" : "text-destructive"} />
          </div>
          <div className="bg-card border rounded-2xl p-5 shadow-soft">
            <div className="font-medium mb-4">Revenue vs Expenses</div>
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={data?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
                  <Bar dataKey="revenue" fill="var(--chart-1)" radius={[8,8,0,0]} />
                  <Bar dataKey="expenses" fill="var(--chart-3)" radius={[8,8,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="bg-card border rounded-2xl p-5 shadow-soft">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`text-2xl font-semibold mt-1 ${tone}`}>{value}</div>
    </div>
  );
}
