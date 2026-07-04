import { useEffect, useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, ArrowUpRight, Sparkles, TrendingUp, AlertTriangle, ShieldCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMYR } from "@/lib/format";

type Props = {
  revenue: number;
  expenses: number;
  loading?: boolean;
};

type Tier = {
  key: "healthy" | "watch" | "attention" | "empty";
  label: string;
  description: string;
  recommendation: string;
  ringColor: string;
  ringGlow: string;
  bgGradient: string;
  accentText: string;
  badgeBg: string;
  Icon: typeof ShieldCheck;
};

function getTier(score: number, hasData: boolean): Tier {
  if (!hasData) {
    return {
      key: "empty",
      label: "No Data Yet",
      description: "Start recording your income to see your Business Health Score.",
      recommendation: "Record your first income to unlock personalized insights.",
      ringColor: "hsl(var(--muted-foreground))",
      ringGlow: "0 0 40px hsl(var(--muted-foreground) / 0.15)",
      bgGradient: "from-muted/40 via-card to-card",
      accentText: "text-muted-foreground",
      badgeBg: "bg-muted text-muted-foreground",
      Icon: Sparkles,
    };
  }
  if (score >= 70) {
    return {
      key: "healthy",
      label: "Healthy",
      description: "Excellent! Your expenses are well controlled and your business is generating healthy cash flow.",
      recommendation: "Keep maintaining healthy spending habits.",
      ringColor: "hsl(142 71% 45%)",
      ringGlow: "0 0 60px hsl(142 71% 45% / 0.35)",
      bgGradient: "from-emerald-500/10 via-card to-card",
      accentText: "text-emerald-600 dark:text-emerald-400",
      badgeBg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
      Icon: ShieldCheck,
    };
  }
  if (score >= 50) {
    return {
      key: "watch",
      label: "Watch Closely",
      description: "Your expenses are starting to increase. Monitor spending and follow up on unpaid invoices.",
      recommendation: "Review unnecessary expenses and collect outstanding payments.",
      ringColor: "hsl(45 93% 47%)",
      ringGlow: "0 0 60px hsl(45 93% 47% / 0.35)",
      bgGradient: "from-amber-500/10 via-card to-card",
      accentText: "text-amber-600 dark:text-amber-400",
      badgeBg: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
      Icon: TrendingUp,
    };
  }
  return {
    key: "attention",
    label: "Needs Attention",
    description: "Your expenses are consuming a large portion of your revenue.",
    recommendation: "Reduce expenses or increase collections to improve your cash flow.",
    ringColor: "hsl(0 72% 51%)",
    ringGlow: "0 0 60px hsl(0 72% 51% / 0.35)",
    bgGradient: "from-red-500/10 via-card to-card",
    accentText: "text-red-600 dark:text-red-400",
    badgeBg: "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/25",
    Icon: AlertTriangle,
  };
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export function BusinessHealthScore({ revenue, expenses, loading }: Props) {
  const hasData = revenue > 0;
  const score = useMemo(() => {
    if (!hasData) return 0;
    const ratio = (expenses / revenue) * 100;
    return Math.max(0, Math.min(100, Math.round(100 - ratio)));
  }, [revenue, expenses, hasData]);

  const tier = getTier(score, hasData);
  const animatedScore = useCountUp(hasData ? score : 0);

  // Ring geometry
  const size = 160;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = hasData ? animatedScore / 100 : 0;
  const dashOffset = circumference * (1 - progress);

  if (loading) {
    return (
      <div className="col-span-2 md:col-span-3 rounded-2xl border bg-card p-6 shadow-soft">
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const Icon = tier.Icon;

  return (
    <div
      className={`col-span-2 md:col-span-3 relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tier.bgGradient} p-6 shadow-soft`}
    >
      {/* Glass accent orb */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full blur-3xl opacity-60"
        style={{ background: tier.ringColor, opacity: 0.15 }}
      />

      <div className="relative flex flex-col sm:flex-row items-center gap-6">
        {/* Progress ring */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth={stroke}
              opacity={0.5}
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
                transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)",
                filter: `drop-shadow(${tier.ringGlow})`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {hasData ? (
              <>
                <div className="text-4xl font-bold tracking-tight tabular-nums">
                  {animatedScore}
                </div>
                <div className="text-xs text-muted-foreground -mt-0.5">/ 100</div>
              </>
            ) : (
              <>
                <div className="text-4xl font-bold text-muted-foreground">--</div>
                <div className="text-xs text-muted-foreground -mt-0.5">/ 100</div>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Activity className="size-4 text-muted-foreground" />
            <h3 className="font-semibold text-base">Business Health Score</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Based on your current cash flow
          </p>

          <div className="mt-3 flex items-center justify-center sm:justify-start">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${tier.badgeBg}`}>
              <Icon className="size-3.5" />
              {tier.label}
            </span>
          </div>

          <p className="mt-3 text-sm text-foreground/90 leading-relaxed">
            {tier.description}
          </p>
          {tier.key !== "empty" && (
            <p className={`mt-1.5 text-xs font-medium ${tier.accentText}`}>
              💡 {tier.recommendation}
            </p>
          )}

          {!hasData && (
            <Button asChild size="sm" className="mt-4">
              <Link to="/invoices"><Plus />Record Income</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Footer */}
      {hasData && (
        <Link
          to="/reports"
          className="relative mt-5 flex items-center justify-between rounded-xl border bg-background/40 backdrop-blur-sm px-4 py-2.5 text-sm hover:bg-background/70 transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-muted-foreground text-xs">Expenses vs Revenue</span>
            <span className="font-medium tabular-nums truncate">
              {formatMYR(expenses)} <span className="text-muted-foreground">/</span> {formatMYR(revenue)}
            </span>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground shrink-0" />
        </Link>
      )}
    </div>
  );
}
