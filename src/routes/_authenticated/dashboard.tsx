import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, AlertCircle, Wallet, Receipt, FileText, CheckCircle2, Circle, Sparkles, Users } from "lucide-react";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { BusinessHealthScore } from "@/components/BusinessHealthScore";


export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

async function loadStats() {
  const today = new Date(); today.setHours(0,0,0,0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const [invoices, receipts, expenses, clients, recentInvoices, recentQuotations] = await Promise.all([
    supabase.from("invoices").select("total, amount_paid, status, issue_date, due_date"),
    supabase.from("receipts").select("amount, payment_date"),
    supabase.from("expenses").select("amount, expense_date"),
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("invoices").select("id, number, total, status, issue_date, clients(client_name)").order("created_at", { ascending: false }).limit(5),
    supabase.from("quotations").select("id, number, total, status, issue_date, clients(client_name)").order("created_at", { ascending: false }).limit(5),
  ]);

  const invs = invoices.data ?? [];
  const rcps = receipts.data ?? [];
  const exps = expenses.data ?? [];

  const todayStr = today.toISOString().slice(0,10);
  const monthStartStr = monthStart.toISOString().slice(0,10);
  const prevMonthStartStr = prevMonthStart.toISOString().slice(0,10);

  // Revenue = actual payments received (from receipts), by payment date
  const todayRev = rcps.filter(r => r.payment_date === todayStr).reduce((s,r) => s + Number(r.amount ?? 0), 0);
  const monthRev = rcps.filter(r => r.payment_date >= monthStartStr).reduce((s,r) => s + Number(r.amount ?? 0), 0);
  const outstanding = invs.reduce((s,i) => s + Math.max(0, Number(i.total ?? 0) - Number(i.amount_paid ?? 0)), 0);
  const monthExp = exps.filter(e => e.expense_date >= monthStartStr).reduce((s,e) => s + Number(e.amount ?? 0), 0);
  const profit = monthRev - monthExp;
  const totalRev = rcps.reduce((s,r) => s + Number(r.amount ?? 0), 0);
  const totalExp = exps.reduce((s,e) => s + Number(e.amount ?? 0), 0);
  // Previous month cumulative (everything up to end of previous month) for trend comparison
  const prevRev = rcps.filter(r => r.payment_date && r.payment_date < monthStartStr).reduce((s,r) => s + Number(r.amount ?? 0), 0);
  const prevExp = exps.filter(e => e.expense_date && e.expense_date < monthStartStr).reduce((s,e) => s + Number(e.amount ?? 0), 0);
  void prevMonthStartStr;

  return {
    todayRev, monthRev, outstanding, monthExp, profit,
    totalRev, totalExp,
    prevRev, prevExp,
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
    { label: "Clients", value: data?.clientCount, icon: Users, accent: "text-primary", raw: true },
  ];


  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your business at a glance."
        action={
          <>
            <Button asChild variant="outline"><Link to="/clients"><Plus />Client</Link></Button>
            <Button asChild><Link to="/quotations"><Plus />Quotation</Link></Button>
          </>
        }
      />

      <OnboardingChecklist />

      <BusinessHealthScore
        revenue={data?.totalRev ?? 0}
        expenses={data?.totalExp ?? 0}
        prevRevenue={data?.prevRev ?? 0}
        prevExpenses={data?.prevExp ?? 0}
        loading={isLoading}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">

        {stats.map((s) => (
          <div key={s.label} className="bg-card border rounded-2xl p-4 sm:p-5 shadow-soft min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">{s.label}</span>
              <s.icon className={`size-4 shrink-0 ${s.accent}`} />
            </div>
            <div className="mt-3 text-base sm:text-xl md:text-2xl font-semibold tracking-tight tabular-nums break-all leading-tight">
              {isLoading ? <Skeleton className="h-7 w-24" /> : s.raw ? (s.value ?? 0) : formatMYR(s.value)}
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


function OnboardingChecklist() {
  const { data, isLoading } = useQuery({
    queryKey: ["onboarding-checklist"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [bp, c, s, q, inv, exp] = await Promise.all([
        supabase.from("business_profiles").select("business_name").eq("user_id", u.user.id).maybeSingle(),
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("services").select("id", { count: "exact", head: true }).is("deleted_at", null),
        supabase.from("quotations").select("id", { count: "exact", head: true }),
        supabase.from("invoices").select("id", { count: "exact", head: true }),
        supabase.from("expenses").select("id", { count: "exact", head: true }),
      ]);
      return {
        profile: !!bp.data?.business_name,
        client: (c.count ?? 0) > 0,
        service: (s.count ?? 0) > 0,
        quotation: (q.count ?? 0) > 0,
        invoice: (inv.count ?? 0) > 0,
        expense: (exp.count ?? 0) > 0,
      };
    },
  });

  if (isLoading || !data) return null;

  const tasks = [
    { key: "profile", label: "Company Profile", done: data.profile, to: "/settings" },
    { key: "client", label: "Client Added", done: data.client, to: "/clients" },
    { key: "service", label: "Service Added", done: data.service, to: "/services" },
    { key: "quotation", label: "First Quotation Created", done: data.quotation, to: "/quotations" },
    { key: "invoice", label: "Create your first Invoice", done: data.invoice, to: "/invoices" },
    { key: "expense", label: "Add your first Expense", done: data.expense, to: "/expenses" },
  ];
  const completed = tasks.filter((t) => t.done).length;
  const pct = Math.round((completed / tasks.length) * 100);
  if (completed === tasks.length) return null;

  return (
    <div className="mb-6 rounded-2xl border bg-gradient-to-br from-primary/5 via-card to-card p-5 shadow-soft">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <span className="text-sm font-medium">You're {pct}% set up!</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Complete the remaining steps to unlock the full BizPocket experience.
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tracking-tight text-primary">{completed}<span className="text-muted-foreground text-base">/{tasks.length}</span></div>
        </div>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {tasks.map((t) => (
          <Link
            key={t.key}
            to={t.to}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition hover:bg-accent/40 ${t.done ? "opacity-70" : ""}`}
          >
            {t.done ? (
              <CheckCircle2 className="size-4 text-success shrink-0" />
            ) : (
              <Circle className="size-4 text-muted-foreground shrink-0" />
            )}
            <span className={t.done ? "line-through text-muted-foreground" : ""}>{t.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

