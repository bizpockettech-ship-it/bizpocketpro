import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  FileText,
  Receipt,
  Users,
  Wallet,
  TrendingDown,
  LineChart,
  Play,
  Sparkles,
  Clock,
  AlertCircle,
  Eye,
  Layers,
  Zap,
  ShieldCheck,
  CircleDollarSign,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import bizpocketIcon from "@/assets/bizpocket-icon.png.asset.json";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Landing,
  head: () => ({
    meta: [
      { title: "BizPocket — Run your business, not your paperwork" },
      {
        name: "description",
        content:
          "BizPocket helps Malaysian freelancers and service providers manage quotations, invoices, clients and cash flow in one simple platform.",
      },
      { property: "og:title", content: "BizPocket — Run your business, not your paperwork" },
      {
        property: "og:description",
        content:
          "Quotations, invoices, clients and cash flow in one simple platform — built for Malaysian freelancers.",
      },
      { property: "og:url", content: "https://bizpocket.my/" },
    ],
    links: [{ rel: "canonical", href: "https://bizpocket.my/" }],
  }),
});

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    let done = false;
    const go = () => { if (done) return; done = true; navigate({ to: "/dashboard", replace: true }); };
    supabase.auth.getSession().then(({ data }) => { if (data.session) go(); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session) go();
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <Nav />
      <Hero />
      <Problem />
      <Features />
      <CashFlow />
      <WhyBizPocket />
      <HowItWorks />
      <FinalCTA />
      <Footer />
    </div>
  );
}

/* ───────────────────────────── Nav ───────────────────────────── */

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <img src={bizpocketIcon.url} alt="BizPocket" className="h-9 w-9 object-contain" />
          <span className="text-lg font-semibold tracking-tight">BizPocket</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#cashflow" className="hover:text-foreground">Cash Flow</a>
          <a href="#how" className="hover:text-foreground">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/auth">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
              Sign in
            </Button>
          </Link>
          <Link to="/auth">
            <Button size="sm" className="rounded-xl">
              Start Free Trial
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ───────────────────────────── Hero ───────────────────────────── */

function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-32 -z-10 mx-auto h-[520px] max-w-5xl rounded-full bg-[radial-gradient(closest-side,oklch(0.85_0.18_142.5_/_0.35),transparent)] blur-3xl" />
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-16 lg:grid-cols-2 lg:gap-10 lg:pt-24">
        <motion.div {...fadeUp}>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-[var(--shadow-soft)]">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Built for Malaysian freelancers
          </div>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Run your business,
            <br />
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              not your paperwork.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Create quotations, send invoices, monitor cash flow, and stay on top of your business
            — without complicated accounting software.
          </p>
          <p className="mt-3 text-sm text-muted-foreground/80">
            No confusing reports. Just everything you need to manage your business with confidence.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/auth">
              <Button size="lg" className="group rounded-xl px-6 shadow-[var(--shadow-lift)]">
                Start Free Trial
                <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              className="rounded-xl px-6"
              asChild
            >
              <a href="#cashflow">
                <Play className="mr-1.5 h-4 w-4" />
                Watch Demo
              </a>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[
              "No Credit Card Required",
              "Setup in under 5 minutes",
              "Designed for Malaysian Freelancers",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-foreground">
                  <Check className="h-3 w-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <DashboardMockup />
          {/* Floating cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="absolute -left-4 top-10 hidden rounded-2xl border border-border bg-card/90 p-3 shadow-[var(--shadow-card)] backdrop-blur-md sm:flex sm:items-center sm:gap-3"
          >
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <ArrowUpRight className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Payment received</div>
              <div className="text-sm font-semibold">RM 2,450.00</div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="absolute -right-4 bottom-12 hidden rounded-2xl border border-border bg-card/90 p-3 shadow-[var(--shadow-card)] backdrop-blur-md sm:flex sm:items-center sm:gap-3"
          >
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-secondary/15 text-secondary">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Invoice sent</div>
              <div className="text-sm font-semibold">INV-2026-018</div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function DashboardMockup() {
  return (
    <div className="relative rounded-3xl border border-border bg-card p-3 shadow-[0_30px_80px_-30px_rgb(15_23_42/0.25)]">
      <div className="rounded-2xl bg-gradient-to-br from-background to-muted/50 p-5">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-success/70" />
          </div>
          <div className="text-xs text-muted-foreground">bizpocket.app/dashboard</div>
          <div className="h-5 w-5 rounded-full bg-muted" />
        </div>

        {/* Page header */}
        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold tracking-tight">Dashboard</div>
            <div className="text-xs text-muted-foreground">Your business at a glance.</div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded-md border border-border px-2 py-1 text-[10px] font-medium">+ Client</span>
            <span className="rounded-md bg-primary px-2 py-1 text-[10px] font-medium text-primary-foreground">+ Quotation</span>
          </div>
        </div>

        {/* Onboarding checklist */}
        <div className="mt-4 rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-card to-card p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              You're 67% set up!
            </div>
            <div className="text-sm font-semibold text-primary">4<span className="text-muted-foreground text-[10px]">/6</span></div>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70" style={{ width: "67%" }} />
          </div>
        </div>

        {/* Business Health Score */}
        <div className="mt-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Business Health</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold tracking-tight text-success">82</span>
                <span className="text-xs text-muted-foreground">/ 100 · Strong</span>
              </div>
            </div>
            <div className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3" /> +18.4% MoM
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5 text-[10px] text-muted-foreground">
            <div className="rounded-md bg-muted/50 px-2 py-1">Cash flow ✓</div>
            <div className="rounded-md bg-muted/50 px-2 py-1">Margins ✓</div>
            <div className="rounded-md bg-muted/50 px-2 py-1">Collections ✓</div>
          </div>
        </div>

        {/* Stat tiles — match real dashboard's 5 metrics */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <MiniStat label="Today's Rev" value="RM 480" icon="up" />
          <MiniStat label="Monthly Rev" value="RM 24,860" icon="up" />
          <MiniStat label="Outstanding" value="RM 5,450" icon="warn" />
          <MiniStat label="Expenses" value="RM 6,210" icon="down" />
          <MiniStat label="Profit" value="RM 18,650" icon="up" />
          <MiniStat label="Clients" value="24" icon="up" />
        </div>

        {/* Recent lists — Invoices + Quotations (match real dashboard) */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                Recent Invoices
              </div>
              <span className="text-[10px] text-muted-foreground">View all</span>
            </div>
            <ul className="space-y-2 text-[11px]">
              <RecentRow primary="INV-014" secondary="Aria Studios" amount="RM 1,200" meta="SENT" />
              <RecentRow primary="INV-013" secondary="Halia Creative" amount="RM 2,450" meta="PAID" ok />
              <RecentRow primary="INV-012" secondary="Lumen Co." amount="RM 850" meta="SENT" />
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                Recent Quotations
              </div>
              <span className="text-[10px] text-muted-foreground">View all</span>
            </div>
            <ul className="space-y-2 text-[11px]">
              <RecentRow primary="QUO-021" secondary="Northwind" amount="RM 3,200" meta="SENT" />
              <RecentRow primary="QUO-020" secondary="Pixel Labs" amount="RM 1,640" meta="ACCEPTED" ok />
              <RecentRow primary="QUO-019" secondary="Bytewise" amount="RM 4,800" meta="DRAFT" />
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: "up" | "down" | "warn" }) {
  const Icon = icon === "down" ? ArrowDownRight : icon === "warn" ? AlertCircle : ArrowUpRight;
  const tone =
    icon === "up"
      ? "bg-success/10 text-success"
      : icon === "warn"
      ? "bg-warning/10 text-warning"
      : "bg-destructive/10 text-destructive";
  return (
    <div className="rounded-xl border border-border bg-card p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className={`grid h-4 w-4 place-items-center rounded ${tone}`}>
          <Icon className="h-2.5 w-2.5" />
        </span>
      </div>
      <div className="mt-1 text-xs font-semibold tracking-tight">{value}</div>
    </div>
  );
}

function RecentRow({
  primary,
  secondary,
  amount,
  meta,
  ok,
}: {
  primary: string;
  secondary: string;
  amount: string;
  meta: string;
  ok?: boolean;
}) {
  return (
    <li className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="truncate font-medium text-foreground">{primary}</div>
        <div className="truncate text-muted-foreground">{secondary}</div>
      </div>
      <div className="text-right">
        <div className="font-semibold text-foreground">{amount}</div>
        <div className={`text-[9px] uppercase tracking-wide ${ok ? "text-success" : "text-muted-foreground"}`}>
          {meta}
        </div>
      </div>
    </li>
  );
}


function MiniChart() {
  // Static SVG mini chart
  const income = [22, 30, 28, 38, 34, 46, 42, 54, 50, 60, 58, 70];
  const expenses = [12, 14, 16, 18, 15, 20, 18, 22, 20, 24, 22, 26];
  const W = 520;
  const H = 140;
  const P = 8;
  const max = 80;
  const step = (W - P * 2) / (income.length - 1);
  const toPath = (arr: number[]) =>
    arr
      .map((v, i) => {
        const x = P + i * step;
        const y = H - P - (v / max) * (H - P * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  const area = (arr: number[]) => {
    const p = toPath(arr);
    return `${p} L${(W - P).toFixed(1)},${(H - P).toFixed(1)} L${P},${(H - P).toFixed(1)} Z`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-32 w-full">
      <defs>
        <linearGradient id="gIncome" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area(income)} fill="url(#gIncome)" />
      <path d={toPath(income)} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d={toPath(expenses)}
        fill="none"
        stroke="var(--muted-foreground)"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ───────────────────────────── Problem ───────────────────────────── */

function Problem() {
  const items = [
    { icon: Clock, text: "Creating invoices manually wastes valuable time." },
    { icon: Eye, text: "Losing track of who has paid you." },
    { icon: LineChart, text: "Not knowing how much money is coming in or going out." },
    { icon: Layers, text: "Using accounting software that feels too complicated." },
  ];
  return (
    <section className="bg-muted/40 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <motion.h2
          {...fadeUp}
          className="mx-auto max-w-3xl text-center text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          Managing your business shouldn't feel complicated.
        </motion.h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <motion.div
              key={i}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.06 }}
              className="group rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <it.icon className="h-5 w-5" />
              </div>
              <p className="mt-5 text-sm leading-relaxed text-foreground">{it.text}</p>
            </motion.div>
          ))}
        </div>
        <motion.p
          {...fadeUp}
          className="mx-auto mt-10 max-w-2xl text-center text-base text-muted-foreground"
        >
          BizPocket removes the complexity so you can focus on serving your clients.
        </motion.p>
      </div>
    </section>
  );
}

/* ───────────────────────────── Features ───────────────────────────── */

function Features() {
  const items = [
    { icon: FileText, title: "Quotation", desc: "Create professional quotations in minutes." },
    { icon: Receipt, title: "Invoice", desc: "Generate beautiful invoices and send them instantly." },
    { icon: Users, title: "Clients", desc: "Manage all your clients in one place." },
    { icon: Wallet, title: "Income", desc: "Track every payment received." },
    { icon: TrendingDown, title: "Expenses", desc: "Record business expenses effortlessly." },
    {
      icon: LineChart,
      title: "Cash Flow Dashboard",
      desc: "Visualise money coming in and going out with an easy-to-understand dashboard so you always know the financial health of your business.",
    },
  ];
  return (
    <section id="features" className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div {...fadeUp} className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything you need to run your business.
          </h2>
        </motion.div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <motion.div
              key={it.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.05 }}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/5 transition group-hover:bg-primary/10" />
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <it.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold">{it.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{it.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── Cash Flow ───────────────────────────── */

function CashFlow() {
  return (
    <section id="cashflow" className="bg-muted/40 py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
        <motion.div {...fadeUp}>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <LineChart className="h-3.5 w-3.5 text-primary" />
            Cash flow, simplified
          </div>
          <h2 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
            Always know where your money goes.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Monitor your business cash flow in real time. See exactly how your business is performing
            without needing accounting knowledge.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              "Total Income",
              "Total Expenses",
              "Net Profit",
              "Outstanding Payments",
              "Monthly Cash Flow",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium">{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Link to="/auth">
              <Button size="lg" className="rounded-xl px-6 shadow-[var(--shadow-lift)]">
                Explore Dashboard
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
          <DashboardMockup />
        </motion.div>
      </div>
    </section>
  );
}

/* ───────────────────────────── Why BizPocket ───────────────────────────── */

function WhyBizPocket() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <motion.h2
          {...fadeUp}
          className="mx-auto max-w-3xl text-center text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          Built for freelancers. Not accountants.
        </motion.h2>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <motion.div
            {...fadeUp}
            className="rounded-3xl border border-border bg-card p-8"
          >
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Traditional accounting software
            </div>
            <h3 className="mt-2 text-xl font-semibold">Built for accountants</h3>
            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              {["Too many features", "Complicated setup", "Hard to learn", "Time consuming"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-destructive/10 text-destructive">
                    ×
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.08 }}
            className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-8 shadow-[var(--shadow-lift)]"
          >
            <div className="absolute right-6 top-6 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              BizPocket
            </div>
            <div className="text-xs font-medium uppercase tracking-wide text-primary">
              Made for you
            </div>
            <h3 className="mt-2 text-xl font-semibold">Designed for daily business operations</h3>
            <ul className="mt-6 space-y-3 text-sm">
              {["Simple", "Fast", "Focused", "Easy to understand"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                  <span className="font-medium">{t}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── How it works ───────────────────────────── */

function HowItWorks() {
  const steps = [
    { icon: ShieldCheck, title: "Set up your business profile", n: "01" },
    { icon: Users, title: "Add your first client", n: "02" },
    { icon: Layers, title: "Create your services", n: "03" },
    { icon: Zap, title: "Generate your first quotation", n: "04" },
  ];
  return (
    <section id="how" className="bg-muted/40 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <motion.h2
          {...fadeUp}
          className="mx-auto max-w-3xl text-center text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          Get started in minutes.
        </motion.h2>

        <div className="relative mt-16">
          {/* connector */}
          <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent lg:block" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                {...fadeUp}
                transition={{ ...fadeUp.transition, delay: i * 0.07 }}
                className="relative rounded-2xl border border-border bg-card p-6 text-center shadow-[var(--shadow-soft)]"
              >
                <div className="mx-auto -mt-12 grid h-14 w-14 place-items-center rounded-2xl border border-border bg-card text-primary shadow-[var(--shadow-card)]">
                  <s.icon className="h-5 w-5" />
                </div>
                <div className="mt-3 text-xs font-semibold tracking-wider text-muted-foreground">
                  STEP {s.n}
                </div>
                <div className="mt-1 text-base font-semibold">{s.title}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────── Final CTA ───────────────────────────── */

function FinalCTA() {
  return (
    <section className="px-6 py-24">
      <motion.div
        {...fadeUp}
        className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-secondary p-10 text-primary-foreground shadow-[0_30px_80px_-30px_rgb(22_163_74/0.55)] sm:p-16"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-black/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Start managing your business the smarter way.
          </h2>
          <p className="mt-4 text-base opacity-90 sm:text-lg">
            Create quotations, send invoices, monitor cash flow and stay on top of your business —
            all from one simple platform.
          </p>
          <div className="mt-8">
            <Link to="/auth">
              <Button
                size="lg"
                variant="secondary"
                className="rounded-xl bg-white px-6 text-primary hover:bg-white/90"
              >
                Start Free Trial
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/* ───────────────────────────── Footer ───────────────────────────── */

function Footer() {
  return (
    <footer className="border-t border-border bg-background py-20">
      <div className="mx-auto max-w-5xl px-6 text-center">
        <motion.h3
          {...fadeUp}
          className="text-3xl font-semibold tracking-tight sm:text-5xl"
        >
          Built by accountants,
          <br />
          <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            for non-accountants.
          </span>
        </motion.h3>
        <p className="mx-auto mt-5 max-w-xl text-sm text-muted-foreground">
          BizPocket is designed to make business finances simple, practical and stress-free for
          freelancers and service providers.
        </p>
        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="grid h-6 w-6 place-items-center rounded-lg bg-primary">
              <Wallet className="h-3 w-3 text-primary-foreground" />
            </div>
            <span>© {new Date().getFullYear()} BizPocket. Made in Malaysia.</span>
          </div>
          <span className="hidden sm:inline text-border">|</span>
          <Link to="/privacy-policy" className="hover:text-foreground transition-colors">
            Privacy Policy
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground/70">
          Powered by BizPocket Technology (003868385-X)
        </p>
      </div>
    </footer>
  );
}
