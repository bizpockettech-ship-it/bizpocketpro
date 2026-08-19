import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Wallet, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatMYR, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/expenses")({
  component: ExpensesPage,
});

const CATEGORIES = [
  "Advertising",
  "Equipment",
  "Fuel",
  "Insurance",
  "Maintenance",
  "Marketing",
  "Meals",
  "Office",
  "Phone & Internet",
  "Professional Fees",
  "Rent",
  "Software",
  "Stationeries",
  "Subscription",
  "Transport",
  "Travel",
  "Utilities",
  "Wages",
  "Others",
];

function ExpensesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    expense_date: new Date().toISOString().slice(0,10),
    category: "Others", description: "", vendor: "", amount: "",
  });
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState<{
    id: string; expense_date: string; category: string; description: string; vendor: string; amount: string;
  } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("expenses").select("*").order("expense_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const monthTotal = (data ?? []).filter(e => {
    const d = new Date(e.expense_date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((s, e) => s + Number(e.amount), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("expenses").insert({
      user_id: u.user.id,
      expense_date: form.expense_date,
      category: form.category,
      description: form.description || null,
      vendor: form.vendor || null,
      amount: Number(form.amount) || 0,
    });
    if (error) return toast.error(error.message);
    toast.success("Expense logged");
    setOpen(false);
    setForm({ expense_date: new Date().toISOString().slice(0,10), category: "Others", description: "", vendor: "", amount: "" });
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }

  function openEdit(e: any) {
    setEditForm({
      id: e.id,
      expense_date: e.expense_date ?? new Date().toISOString().slice(0,10),
      category: e.category ?? "Others",
      description: e.description ?? "",
      vendor: e.vendor ?? "",
      amount: e.amount?.toString() ?? "",
    });
    setEditOpen(true);
  }

  async function saveEdit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!editForm) return;
    const { error } = await supabase.from("expenses").update({
      expense_date: editForm.expense_date,
      category: editForm.category,
      description: editForm.description || null,
      vendor: editForm.vendor || null,
      amount: Number(editForm.amount) || 0,
    }).eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Expense updated");
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }

  async function doDelete() {
    if (!editForm) return;
    const { error } = await supabase.from("expenses").delete().eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Expense deleted");
    setDeleteOpen(false);
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }

  return (
    <div>
      <PageHeader
        title="Expenses"
        description="Track every cost. See where money goes."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus />New Expense</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New expense</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Date</Label><Input type="date" required value={form.expense_date} onChange={e => setForm({...form, expense_date: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Category</Label>
                    <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2"><Label>Vendor</Label><Input value={form.vendor} onChange={e => setForm({...form, vendor: e.target.value})} /></div>
                <div className="space-y-2"><Label>Description</Label><Textarea rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
                <div className="space-y-2"><Label>Amount (MYR)</Label><Input required type="number" step="0.01" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} /></div>
                <DialogFooter><Button type="submit">Save expense</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="bg-card border rounded-2xl p-5 shadow-soft mb-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">This month</div>
        <div className="text-2xl font-semibold mt-1">{formatMYR(monthTotal)}</div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={Wallet} title="No expenses logged" description="Start tracking expenses to see your true profit." />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {data.map((e) => (
            <button
              type="button"
              key={e.id}
              onClick={() => openEdit(e)}
              className="w-full text-left flex items-center justify-between gap-3 p-4 hover:bg-accent/30 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium truncate">{e.description || e.vendor || e.category}</span>
                  <Badge variant="secondary" className="shrink-0">{e.category}</Badge>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">{e.vendor ? `${e.vendor} · ` : ""}{formatDate(e.expense_date)}</div>
              </div>
              <div className="font-semibold text-destructive shrink-0">−{formatMYR(e.amount)}</div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit expense</DialogTitle></DialogHeader>
          {editForm && (
            <form onSubmit={saveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Date</Label><Input type="date" required value={editForm.expense_date} onChange={ev => setEditForm({...editForm, expense_date: ev.target.value})} /></div>
                <div className="space-y-2"><Label>Category</Label>
                  <Select value={editForm.category} onValueChange={v => setEditForm({...editForm, category: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>Vendor</Label><Input value={editForm.vendor} onChange={ev => setEditForm({...editForm, vendor: ev.target.value})} /></div>
              <div className="space-y-2"><Label>Description</Label><Textarea rows={2} value={editForm.description} onChange={ev => setEditForm({...editForm, description: ev.target.value})} /></div>
              <div className="space-y-2"><Label>Amount (MYR)</Label><Input required type="number" step="0.01" value={editForm.amount} onChange={ev => setEditForm({...editForm, amount: ev.target.value})} /></div>
              <DialogFooter className="sm:justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 /> Delete
                </Button>
                <Button type="submit">Save changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the expense and it will no longer appear in reports.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete expense
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
