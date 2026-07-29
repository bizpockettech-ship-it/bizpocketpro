import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { formatMYR, formatMoney, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Download, FileSpreadsheet } from "lucide-react";

export const Route = createFileRoute("/_authenticated/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const [rcp, exp, biz] = await Promise.all([
        supabase.from("receipts").select("payment_date, amount"),
        supabase.from("expenses").select("expense_date, amount, category"),
        u.user ? supabase.from("business_profiles").select("*").eq("user_id", u.user.id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      const months: Record<string, { month: string; revenue: number; expenses: number }> = {};
      const monthKey = (d: string) => d?.slice(0, 7);
      (rcp.data ?? []).forEach((r: any) => {
        const k = monthKey(r.payment_date); if (!k) return;
        months[k] ??= { month: k, revenue: 0, expenses: 0 };
        months[k].revenue += Number(r.amount ?? 0);
      });
      (exp.data ?? []).forEach((e: any) => {
        const k = monthKey(e.expense_date); if (!k) return;
        months[k] ??= { month: k, revenue: 0, expenses: 0 };
        months[k].expenses += Number(e.amount ?? 0);
      });
      const series = Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
      const totalRevenue = series.reduce((s, x) => s + x.revenue, 0);
      const totalExpenses = series.reduce((s, x) => s + x.expenses, 0);
      return {
        series,
        totalRevenue,
        totalExpenses,
        profit: totalRevenue - totalExpenses,
        receipts: (rcp.data ?? []) as any[],
        expenses: (exp.data ?? []) as any[],
        business: (biz as any).data,
      };
    },
  });

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    (data?.receipts ?? []).forEach((r: any) => r.payment_date && set.add(r.payment_date.slice(0, 7)));
    (data?.expenses ?? []).forEach((e: any) => e.expense_date && set.add(e.expense_date.slice(0, 7)));
    const now = new Date();
    set.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [data]);

  const [month, setMonth] = useState<string>("");
  const selectedMonth = month || availableMonths[0] || "";

  const pl = useMemo(() => {
    if (!selectedMonth) return null;
    const revenue = (data?.receipts ?? [])
      .filter((r: any) => r.payment_date?.startsWith(selectedMonth))
      .reduce((s: number, r: any) => s + Number(r.amount ?? 0), 0);
    const byCat: Record<string, number> = {};
    (data?.expenses ?? [])
      .filter((e: any) => e.expense_date?.startsWith(selectedMonth))
      .forEach((e: any) => {
        const c = e.category || "Uncategorised";
        byCat[c] = (byCat[c] ?? 0) + Number(e.amount ?? 0);
      });
    const expensesTotal = Object.values(byCat).reduce((s, v) => s + v, 0);
    return { revenue, byCat, expensesTotal, netProfit: revenue - expensesTotal };
  }, [data, selectedMonth]);

  const monthLabel = (m: string) => {
    if (!m) return "";
    const [y, mo] = m.split("-").map(Number);
    return new Date(y, mo - 1, 1).toLocaleDateString("en-MY", { month: "long", year: "numeric" });
  };

  const downloadPL = () => {
    if (!pl || !selectedMonth) return;
    const b = data?.business ?? {};
    const cur: string = b.currency || "MYR";
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const M = 40;

    doc.setFillColor(22, 163, 74);
    doc.rect(0, 0, W, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(20, 20, 20);
    doc.text(b.business_name ?? "Your Business", M, 50);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    const bizLines = [b.address, b.phone, b.email].filter(Boolean) as string[];
    bizLines.forEach((l, i) => doc.text(l, M, 66 + i * 12));

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(22, 163, 74);
    doc.text("PROFIT & LOSS", W - M, 50, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(monthLabel(selectedMonth), W - M, 68, { align: "right" });
    doc.text(`Generated ${formatDate(new Date())}`, W - M, 82, { align: "right" });

    let y = Math.max(66 + bizLines.length * 12, 96) + 10;
    doc.setDrawColor(230, 230, 230);
    doc.line(M, y, W - M, y);
    y += 20;

    // Revenue
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 20, 20);
    doc.text("Revenue", M, y);
    y += 6;
    autoTable(doc, {
      startY: y,
      head: [["Item", "Amount"]],
      body: [["Sales & services (receipts)", formatMoney(pl.revenue, cur)]],
      foot: [["Total revenue", formatMoney(pl.revenue, cur)]],
      styles: { fontSize: 10, cellPadding: 8 },
      headStyles: { fillColor: [245, 247, 245], textColor: [60, 60, 60] },
      footStyles: { fillColor: [245, 247, 245], textColor: [20, 20, 20], fontStyle: "bold" },
      columnStyles: { 1: { halign: "right", cellWidth: 140 } },
      margin: { left: M, right: M },
      theme: "plain",
    });
    y = (doc as any).lastAutoTable.finalY + 18;

    // Expenses
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 20, 20);
    doc.text("Expenses", M, y);
    y += 6;
    const expRows = Object.entries(pl.byCat).sort((a, b) => b[1] - a[1]);
    autoTable(doc, {
      startY: y,
      head: [["Category", "Amount"]],
      body: expRows.length ? expRows.map(([c, v]) => [c, formatMoney(v, cur)]) : [["No expenses recorded", formatMoney(0, cur)]],
      foot: [["Total expenses", formatMoney(pl.expensesTotal, cur)]],
      styles: { fontSize: 10, cellPadding: 8 },
      headStyles: { fillColor: [245, 247, 245], textColor: [60, 60, 60] },
      footStyles: { fillColor: [245, 247, 245], textColor: [20, 20, 20], fontStyle: "bold" },
      columnStyles: { 1: { halign: "right", cellWidth: 140 } },
      margin: { left: M, right: M },
      theme: "plain",
    });
    y = (doc as any).lastAutoTable.finalY + 20;

    // Net profit
    const positive = pl.netProfit >= 0;
    doc.setFillColor(positive ? 240 : 254, positive ? 250 : 242, positive ? 244 : 242);
    doc.roundedRect(M, y, W - M * 2, 60, 8, 8, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(positive ? "Net profit" : "Net loss", M + 16, y + 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(positive ? 22 : 220, positive ? 163 : 38, positive ? 74 : 38);
    doc.text(formatMoney(Math.abs(pl.netProfit), cur), W - M - 16, y + 38, { align: "right" });

    const pageH = doc.internal.pageSize.getHeight();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Generated by BizPocket · ${b.business_name ?? ""}`, M, pageH - 24);

    doc.save(`profit-loss-${selectedMonth}.pdf`);
  };

  const downloadCSV = () => {
    if (!pl || !selectedMonth) return;
    const b = data?.business ?? {};
    const cur: string = b.currency || "MYR";
    const esc = (v: string | number) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows: (string | number)[][] = [
      ["Profit & Loss Statement"],
      ["Business", b.business_name ?? ""],
      ["Period", monthLabel(selectedMonth)],
      ["Currency", cur],
      ["Generated", formatDate(new Date())],
      [],
      ["Section", "Category", "Amount"],
      ["Revenue", "Sales & services (receipts)", pl.revenue.toFixed(2)],
      ["Revenue", "Total revenue", pl.revenue.toFixed(2)],
      [],
    ];
    const expRows = Object.entries(pl.byCat).sort((a, b) => b[1] - a[1]);
    if (expRows.length) {
      expRows.forEach(([c, v]) => rows.push(["Expenses", c, v.toFixed(2)]));
    } else {
      rows.push(["Expenses", "No expenses recorded", "0.00"]);
    }
    rows.push(["Expenses", "Total expenses", pl.expensesTotal.toFixed(2)]);
    rows.push([]);
    rows.push([pl.netProfit >= 0 ? "Net profit" : "Net loss", "", pl.netProfit.toFixed(2)]);

    const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `profit-loss-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <div className="bg-card border rounded-2xl p-5 shadow-soft mb-6">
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

          <div className="bg-card border rounded-2xl p-5 shadow-soft">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <div>
                <div className="font-medium">Profit & Loss</div>
                <div className="text-sm text-muted-foreground">Monthly summary — download as PDF or CSV.</div>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
                <Select value={selectedMonth} onValueChange={setMonth}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select month" /></SelectTrigger>
                  <SelectContent>
                    {availableMonths.map((m) => (
                      <SelectItem key={m} value={m}>{monthLabel(m)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={downloadCSV} disabled={!pl} className="shrink-0">
                  <FileSpreadsheet className="h-4 w-4 shrink-0" /> CSV
                </Button>
                <Button onClick={downloadPL} disabled={!pl} className="shrink-0">
                  <Download className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Download PDF</span>
                  <span className="sm:hidden">PDF</span>
                </Button>
              </div>
            </div>

            {pl && (
              <div className="space-y-4">
                <PLRow label="Total revenue" value={formatMYR(pl.revenue)} bold />
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Expenses by category</div>
                  {Object.keys(pl.byCat).length ? (
                    <div className="space-y-1">
                      {Object.entries(pl.byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => (
                        <PLRow key={c} label={c} value={formatMYR(v)} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">No expenses recorded.</div>
                  )}
                  <div className="mt-2 pt-2 border-t">
                    <PLRow label="Total expenses" value={formatMYR(pl.expensesTotal)} bold />
                  </div>
                </div>
                <div className="pt-3 border-t">
                  <PLRow
                    label={pl.netProfit >= 0 ? "Net profit" : "Net loss"}
                    value={formatMYR(Math.abs(pl.netProfit))}
                    bold
                    tone={pl.netProfit >= 0 ? "text-success" : "text-destructive"}
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function PLRow({ label, value, bold, tone }: { label: string; value: string; bold?: boolean; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className={`${bold ? "font-semibold" : "text-sm text-muted-foreground"}`}>{label}</div>
      <div className={`${bold ? "font-semibold" : "text-sm"} ${tone ?? ""}`}>{value}</div>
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
