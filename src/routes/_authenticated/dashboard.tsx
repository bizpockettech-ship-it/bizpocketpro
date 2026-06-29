import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, AlertCircle, Wallet, Receipt, Users, FileText, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

async function loadStats() {
  const today = new Date(); today.setHours(0,0,0,0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [invoices, expenses, clients, recentInvoices, recentQuotations] = await Promise.all([
    supabase.from("invoices").select("total, amount_paid, status, issue_date, due_date"),
    supabase.from("expenses").select("amount, expense_date"),
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("invoices").select("id, number, total, status, issue_date, clients(client_name)").order("created_at", { ascending: false }).limit(5),
    supabase.from("quotations").select("id, number, total, status, issue_date, clients(client_name)").order("created_at", { ascending: false }).limit(5),
  ]);

  const invs = invoices.data ?? [];
  const exps = expenses.data ?? [];

  const todayStr = today.toISOString().slice(0,10);
  const monthStartStr = monthStart.toISOString().slice(0,10);

  const todayRev = invs.filter(i => i.issue_date === todayStr).reduce((s,i) => s + Number(i.amount_paid ?? 0), 0);
  const monthRev = invs.filter(i => i.issue_date >= monthStartStr).reduce((s,i) => s + Number(i.amount_paid ?? 0), 0);
  const outstanding = invs.reduce((s,i) => s + Math.max(0, Number(i.total ?? 0) - Number(i.amount_paid ?? 0)), 0);
  const monthExp = exps.filter(e => e.expense_date >= monthStartStr).reduce((s,e) => s + Number(e.amount ?? 0), 0);
  const profit = monthRev - monthExp;

  return {
    todayRev, monthRev, outstanding, monthExp, profit,
    clientCount: clients.count ?? 0,
    recentInvoices: recentInvoices.data ?? [],
    recentQuotations: recentQuotations.data ?? [],
  };
}

function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: loadStats });

  const stats = [
    { label: "Today's Revenue", value: data?.todayRev, icon: TrendingUp, accent: "text-success" },
    { label: "Monthly Revenue", value: data?.monthRev, icon: TrendingUp, accent: "text-success" },
    { label: "Outstanding", value: data?.outstanding, icon: AlertCircle, accent: "text-warning" },
    { label: "Monthly Expenses", value: data?.monthExp, icon: Wallet, accent: "text-destructive" },
    { label: "Profit (Month)", value: data?.profit, icon: TrendingUp, accent: (data?.profit ?? 0) >= 0 ? "text-success" : "text-destructive" },
    { label: "Total Clients", value: data?.clientCount, icon: Users, accent: "text-foreground", raw: true },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your business at a glance."
        action={
          <>
            <Button asChild variant="outline"><Link to="/quotations"><Plus />Quotation</Link></Button>
            <Button asChild><Link to="/invoices"><Plus />Invoice</Link></Button>
          </>
        }
      />

      <OnboardingChecklist />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">

        {stats.map((s) => (
          <div key={s.label} className="bg-card border rounded-2xl p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{s.label}</span>
              <s.icon className={`size-4 ${s.accent}`} />
            </div>
            <div className="mt-3 text-2xl font-semibold tracking-tight">
              {isLoading ? <Skeleton className="h-8 w-24" /> : (s.raw ? s.value ?? 0 : formatMYR(s.value))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
        <RecentList
          title="Recent Invoices"
          icon={Receipt}
          to="/invoices"
          rows={(data?.recentInvoices ?? []).map((i: any) => ({
            id: i.id, primary: i.number, secondary: i.clients?.client_name ?? "—",
            amount: i.total, meta: i.status, date: i.issue_date,
          }))}
          loading={isLoading}
        />
        <RecentList
          title="Recent Quotations"
          icon={FileText}
          to="/quotations"
          rows={(data?.recentQuotations ?? []).map((q: any) => ({
            id: q.id, primary: q.number, secondary: q.clients?.client_name ?? "—",
            amount: q.total, meta: q.status, date: q.issue_date,
          }))}
          loading={isLoading}
        />
      </div>
    </div>
  );
}

function RecentList({ title, icon: Icon, to, rows, loading }: any) {
  return (
    <div className="bg-card border rounded-2xl shadow-soft overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b">
        <div className="flex items-center gap-2 font-medium"><Icon className="size-4 text-muted-foreground" />{title}</div>
        <Button asChild size="sm" variant="ghost"><Link to={to}>View all</Link></Button>
      </div>
      <div className="divide-y">
        {loading ? (
          [...Array(3)].map((_,i) => <div key={i} className="p-4"><Skeleton className="h-10 w-full" /></div>)
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Nothing yet.</div>
        ) : rows.map((r: any) => (
          <div key={r.id} className="flex items-center justify-between px-5 py-3">
            <div className="min-w-0">
              <div className="font-medium text-sm truncate">{r.primary}</div>
              <div className="text-xs text-muted-foreground truncate">{r.secondary} · {formatDate(r.date)}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-sm">{formatMYR(r.amount)}</div>
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">{r.meta}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
