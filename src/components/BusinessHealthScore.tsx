import { useEffect, useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Plus,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatMYR } from "@/lib/format";

type Props = {
  revenue: number;
  expenses: number;
  prevRevenue?: number;
  prevExpenses?: number;
  loading?: boolean;
};

type TierKey = "healthy" | "watch" | "attention" | "empty";

type Tier = {
  key: TierKey;
  label: string;
  insight: string;
  recommendation: string;
  ringColor: string;
  ringGlow: string;
  bgGradient: string;
  accentText: string;
  badgeBg: string;
  recBg: string;
  Icon: typeof ShieldCheck;
};

function computeScore(revenue: number, expenses: number): number {
  if (revenue <= 0) return 0;
  const ratio = (expenses / revenue) * 100;
  return Math.max(0, Math.min(100, Math.round(100 - ratio)));
}

function getTier(score: number, hasData: boolean): Tier {
  if (!hasData) {
    return {
      key: "empty",
      label: "No Data Yet",
      insight: "Record your first income to unlock your Business Health Score.",
      recommendation: "",
      ringColor: "hsl(var(--muted-foreground))",
      ringGlow: "0 0 30px hsl(var(--muted-foreground) / 0.15)",
      bgGradient:
        "bg-[radial-gradient(120%_120%_at_50%_0%,hsl(var(--muted)/0.35)_0%,hsl(var(--card))_55%,hsl(var(--card))_100%)]",
      accentText: "text-muted-foreground",
      badgeBg: "bg-muted text-muted-foreground",
      recBg: "bg-muted/40",
      Icon: Sparkles,
    };
  }
  if (score >= 70) {
    return {
      key: "healthy",
      label: "Healthy",
      insight:
        "Excellent! Your business is keeping expenses under control and maintaining healthy cash flow.",
      recommendation: "Great job! Keep maintaining healthy spending habits.",
      ringColor: "hsl(142 71% 45%)",
      ringGlow: "0 0 40px hsl(142 71% 45% / 0.35)",
      bgGradient:
        "bg-[radial-gradient(120%_120%_at_50%_0%,hsl(142_71%_45%/0.10)_0%,hsl(var(--card))_55%,hsl(var(--card))_100%)]",
      accentText: "text-emerald-600 dark:text-emerald-400",
      badgeBg:
        "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20 shadow-[0_1px_2px_rgba(16,185,129,0.15)]",
      recBg:
        "bg-emerald-500/8 ring-1 ring-emerald-500/15",
      Icon: ShieldCheck,
    };
  }
  if (score >= 50) {
    return {
      key: "watch",
      label: "Watch Closely",
      insight:
        "Your expenses are increasing. Keep an eye on your spending and collect unpaid invoices.",
      recommendation: "Try following up on outstanding invoices this week.",
      ringColor: "hsl(38 92% 50%)",
      ringGlow: "0 0 40px hsl(38 92% 50% / 0.35)",
      bgGradient:
        "bg-[radial-gradient(120%_120%_at_50%_0%,hsl(45_93%_58%/0.12)_0%,hsl(var(--card))_55%,hsl(var(--card))_100%)]",
      accentText: "text-amber-600 dark:text-amber-400",
      badgeBg:
        "bg-amber-500/12 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/20 shadow-[0_1px_2px_rgba(245,158,11,0.15)]",
      recBg: "bg-amber-500/8 ring-1 ring-amber-500/15",
      Icon: TrendingUp,
    };
  }
  return {
    key: "attention",
    label: "Needs Attention",
    insight:
      "Expenses are consuming a large portion of your revenue. Review unnecessary spending and improve collections.",
    recommendation: "Reduce unnecessary expenses or increase collections.",
    ringColor: "hsl(0 72% 51%)",
    ringGlow: "0 0 40px hsl(0 72% 51% / 0.35)",
    bgGradient:
      "bg-[radial-gradient(120%_120%_at_50%_0%,hsl(0_72%_60%/0.10)_0%,hsl(var(--card))_55%,hsl(var(--card))_100%)]",
    accentText: "text-red-600 dark:text-red-400",
    badgeBg:
      "bg-red-500/12 text-red-700 dark:text-red-300 ring-1 ring-red-500/20 shadow-[0_1px_2px_rgba(239,68,68,0.15)]",
    recBg: "bg-red-500/8 ring-1 ring-red-500/15",
    Icon: AlertTriangle,
  };
}

function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export function BusinessHealthScore({
  revenue,
  expenses,
  prevRevenue = 0,
  prevExpenses = 0,
  loading,
}: Props) {
  const hasData = revenue > 0;
  const score = useMemo(() => computeScore(revenue, expenses), [revenue, expenses]);
  const prevScore = useMemo(
    () => (prevRevenue > 0 ? computeScore(prevRevenue, prevExpenses) : null),
    [prevRevenue, prevExpenses],
  );
  const delta = prevScore !== null && hasData ? score - prevScore : null;

  const tier = getTier(score, hasData);
  const animatedScore = useCountUp(hasData ? score : 0, 1000);

  const expenseRatio = revenue > 0 ? Math.round((expenses / revenue) * 100) : 0;

  // Ring geometry (25% larger)
  const size = 200;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = hasData ? animatedScore / 100 : 0;
  const dashOffset = circumference * (1 - progress);

  if (loading) {
    return (
      <div className="rounded-[20px] border bg-card p-6 shadow-soft">
        <Skeleton className="h-52 w-full" />
      </div>
    );
  }

  const Icon = tier.Icon;

  return (
    <div
      className={`relative overflow-hidden rounded-[20px] border ${tier.bgGradient} p-6 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-8px_rgba(0,0,0,0.08)]`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          <h3 className="font-semibold text-sm sm:text-base">Business Health Score</h3>
        </div>
        {hasData && delta !== null && <TrendPill delta={delta} />}
      </div>
      <p className="text-xs text-muted-foreground mt-0.5">
        Based on your current cash flow
      </p>

      <div className="mt-5 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        {/* Progress ring */}
        <div className="relative shrink-0 animate-fade-in" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth={stroke}
              opacity={0.45}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={tier.ringColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1)",
                filter: `drop-shadow(${tier.ringGlow})`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {hasData ? (
              <>
                <div className="text-6xl font-bold tracking-tight tabular-nums leading-none">
                  {animatedScore}
                </div>
                <div className="text-xs text-muted-foreground mt-1.5">/ 100</div>
              </>
            ) : (
              <>
                <div className="text-6xl font-bold text-muted-foreground/60 leading-none">--</div>
                <div className="text-xs text-muted-foreground mt-1.5">/ 100</div>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 text-center sm:text-left w-full">
          <div className="flex items-center justify-center sm:justify-start">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium animate-fade-in ${tier.badgeBg}`}
            >
              <Icon className="size-3.5" />
              {tier.label}
            </span>
          </div>

          <p className="mt-3 text-sm text-foreground/90 leading-relaxed animate-fade-in">
            {tier.insight}
          </p>

          {tier.recommendation && (
            <div
              className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed animate-fade-in ${tier.recBg}`}
            >
              <span className="font-medium">💡 {tier.recommendation}</span>
            </div>
          )}

          {!hasData && (
            <Button asChild size="sm" className="mt-4">
              <Link to="/invoices">
                <Plus />
                Record Income
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Breakdown + Why */}
      {hasData && (
        <div className="mt-6 pt-5 border-t border-border/60">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            <BreakdownRow label="Revenue" value={formatMYR(revenue)} />
            <BreakdownRow label="Expenses" value={formatMYR(expenses)} />
            <BreakdownRow label="Expense Ratio" value={`${expenseRatio}%`} />
            <BreakdownRow
              label="Health Score"
              value={`${score}`}
              accent={tier.accentText}
            />
          </div>

          <div className="mt-4 flex justify-end">
            <WhyDrawer
              revenue={revenue}
              expenses={expenses}
              expenseRatio={expenseRatio}
              score={score}
              tier={tier}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function BreakdownRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm font-semibold tabular-nums ${accent ?? ""}`}>{value}</span>
    </div>
  );
}

function TrendPill({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20 px-2 py-0.5 text-[11px] font-medium">
        <ArrowUp className="size-3" />+{delta} <span className="text-muted-foreground font-normal">this month</span>
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 text-red-700 dark:text-red-300 ring-1 ring-red-500/20 px-2 py-0.5 text-[11px] font-medium">
        <ArrowDown className="size-3" />
        {delta} <span className="text-muted-foreground font-normal">this month</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground ring-1 ring-border px-2 py-0.5 text-[11px] font-medium">
      <ArrowRight className="size-3" />
      Stable
    </span>
  );
}

function WhyDrawer({
  revenue,
  expenses,
  expenseRatio,
  score,
  tier,
}: {
  revenue: number;
  expenses: number;
  expenseRatio: number;
  score: number;
  tier: Tier;
}) {
  const explanation =
    tier.key === "healthy"
      ? `Your expenses currently represent only ${expenseRatio}% of your revenue. This indicates strong positive cash flow and healthy spending habits.`
      : tier.key === "watch"
        ? `Your expenses are about ${expenseRatio}% of your revenue. That's still workable, but rising costs or unpaid invoices could pull your score down.`
        : `Your expenses are about ${expenseRatio}% of your revenue. That leaves very little cash in the business — a good moment to review spending or chase outstanding payments.`;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <HelpCircle className="size-3.5" />
          Why is my score?
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Business Health Breakdown</SheetTitle>
          <SheetDescription>
            How your Business Health Score is calculated.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <div className="rounded-xl border p-4 space-y-3">
            <BreakdownRow label="Revenue" value={formatMYR(revenue)} />
            <BreakdownRow label="Expenses" value={formatMYR(expenses)} />
            <BreakdownRow label="Expense Ratio" value={`${expenseRatio}%`} />
            <BreakdownRow
              label="Current Health Score"
              value={`${score} / 100`}
              accent={tier.accentText}
            />
          </div>

          <div className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${tier.recBg}`}>
            {explanation}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Your score is a simple way to see how much of what you earn stays in your business
            after expenses. The lower your expense ratio, the higher your score.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
