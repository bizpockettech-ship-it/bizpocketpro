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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Package, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatMYR } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/services")({
  component: ServicesPage,
});

type EditForm = {
  id: string;
  name: string;
  description: string;
  unit_price: string;
  category: string;
  default_tax: string;
  active: boolean;
};

function ServicesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", unit_price: "", category: "", default_tax: "0" });
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState<EditForm | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").is("deleted_at", null).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (data ?? []).filter(s => !q || s.name?.toLowerCase().includes(q.toLowerCase()));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("services").insert({
      user_id: u.user.id,
      name: form.name,
      description: form.description || null,
      unit_price: Number(form.unit_price) || 0,
      category: form.category || null,
      default_tax: Number(form.default_tax) || 0,
    });
    if (error) return toast.error(error.message);
    toast.success("Service added");
    setOpen(false);
    setForm({ name: "", description: "", unit_price: "", category: "", default_tax: "0" });
    qc.invalidateQueries({ queryKey: ["services"] });
  }

  function openEdit(s: any) {
    setEditForm({
      id: s.id,
      name: s.name ?? "",
      description: s.description ?? "",
      unit_price: s.unit_price?.toString() ?? "",
      category: s.category ?? "",
      default_tax: s.default_tax?.toString() ?? "0",
      active: s.active ?? true,
    });
    setEditOpen(true);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm) return;
    const { error } = await supabase.from("services").update({
      name: editForm.name,
      description: editForm.description || null,
      unit_price: Number(editForm.unit_price) || 0,
      category: editForm.category || null,
      default_tax: Number(editForm.default_tax) || 0,
      active: editForm.active,
    }).eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Service updated");
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["services"] });
  }

  async function doDelete() {
    if (!editForm) return;
    const deletedAt = new Date().toISOString();
    const { error } = await supabase.from("services").update({ deleted_at: deletedAt }).eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Service deleted", {
      action: { label: "Undo", onClick: () => undoDelete(editForm.id) },
      duration: 5000,
    });
    setDeleteOpen(false);
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["services"] });
  }

  async function undoDelete(id: string) {
    const { error } = await supabase.from("services").update({ deleted_at: null }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Service restored");
    qc.invalidateQueries({ queryKey: ["services"] });
  }

  return (
    <div>
      <PageHeader
        title="Services"
        description="Reusable line items for quotations and invoices."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus />New Service</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New service</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2"><Label>Name *</Label><Input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="space-y-2"><Label>Description</Label><Textarea rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>Unit price (MYR)</Label><Input type="number" step="0.01" value={form.unit_price} onChange={e => setForm({...form, unit_price: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Tax %</Label><Input type="number" step="0.01" value={form.default_tax} onChange={e => setForm({...form, default_tax: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Category</Label><Input value={form.category} onChange={e => setForm({...form, category: e.target.value})} /></div>
                </div>
                <DialogFooter><Button type="submit">Save service</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative mb-4 max-w-md">
        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search services" className="pl-9" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Package} title="No services yet" description="Create reusable services to speed up quoting." />
      ) : (
        <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
          {filtered.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => openEdit(s)}
              className="w-full text-left flex items-center justify-between p-4 hover:bg-accent/30 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.name}</span>
                  {s.category && <Badge variant="secondary">{s.category}</Badge>}
                  {!s.active && <Badge variant="outline">Inactive</Badge>}
                </div>
                {s.description && <div className="text-xs text-muted-foreground truncate mt-0.5">{s.description}</div>}
              </div>
              <div className="text-right">
                <div className="font-semibold">{formatMYR(s.unit_price)}</div>
                {Number(s.default_tax) > 0 && <div className="text-[11px] text-muted-foreground">+{s.default_tax}% tax</div>}
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit service</DialogTitle></DialogHeader>
          {editForm && (
            <form onSubmit={saveEdit} className="space-y-4">
              <div className="space-y-2"><Label>Name *</Label><Input required value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></div>
              <div className="space-y-2"><Label>Description</Label><Textarea rows={2} value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Unit price (MYR)</Label><Input type="number" step="0.01" value={editForm.unit_price} onChange={e => setEditForm({...editForm, unit_price: e.target.value})} /></div>
                <div className="space-y-2"><Label>Tax %</Label><Input type="number" step="0.01" value={editForm.default_tax} onChange={e => setEditForm({...editForm, default_tax: e.target.value})} /></div>
                <div className="space-y-2"><Label>Category</Label><Input value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value})} /></div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label className="text-sm">Active</Label>
                  <div className="text-xs text-muted-foreground">Inactive services are hidden from pickers.</div>
                </div>
                <Switch checked={editForm.active} onCheckedChange={(v) => setEditForm({...editForm, active: v})} />
              </div>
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
            <AlertDialogTitle>Delete this service?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the service. Existing quotations and invoices that already used it keep their line items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={doDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete service
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
