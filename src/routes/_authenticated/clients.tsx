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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Users, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/clients")({
  component: ClientsPage,
});

function ClientsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ client_name: "", company_name: "", phone: "", email: "", address: "", notes: "" });

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<{ id: string; client_name: string; company_name: string; phone: string; email: string; address: string; notes: string } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (data ?? []).filter(c =>
    !q || c.client_name?.toLowerCase().includes(q.toLowerCase()) ||
    c.company_name?.toLowerCase().includes(q.toLowerCase()) ||
    c.email?.toLowerCase().includes(q.toLowerCase())
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("clients").insert({ ...form, user_id: u.user.id });
    if (error) return toast.error(error.message);
    toast.success("Client added");
    setOpen(false);
    setForm({ client_name: "", company_name: "", phone: "", email: "", address: "", notes: "" });
    qc.invalidateQueries({ queryKey: ["clients"] });
  }

  function openEdit(client: any) {
    setEditForm({
      id: client.id,
      client_name: client.client_name ?? "",
      company_name: client.company_name ?? "",
      phone: client.phone ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      notes: client.notes ?? "",
    });
    setEditOpen(true);
  }

  async function update(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm) return;
    const { error } = await supabase.from("clients").update({
      client_name: editForm.client_name,
      company_name: editForm.company_name,
      phone: editForm.phone,
      email: editForm.email,
      address: editForm.address,
      notes: editForm.notes,
    }).eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Client updated");
    setEditOpen(false);
    setEditForm(null);
    qc.invalidateQueries({ queryKey: ["clients"] });
  }

  async function doDelete() {
    if (!editForm) return;
    const { error } = await supabase.from("clients").delete().eq("id", editForm.id);
    if (error) return toast.error(error.message);
    toast.success("Client deleted");
    setDeleteOpen(false);
    setEditOpen(false);
    setEditForm(null);
    qc.invalidateQueries({ queryKey: ["clients"] });
  }

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Everyone you bill."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus />New Client</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New client</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Client name *</Label><Input required value={form.client_name} onChange={e => setForm({...form, client_name: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Company</Label><Input value={form.company_name} onChange={e => setForm({...form, company_name: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
                </div>
                <div className="space-y-2"><Label>Address</Label><Textarea rows={2} value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
                <div className="space-y-2"><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
                <DialogFooter><Button type="submit">Save client</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative mb-4 max-w-md">
        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search clients" className="pl-9" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No clients yet" description="Add your first client to start sending quotations and invoices." />
      ) : (
        <>
          <div className="bg-card border rounded-2xl shadow-soft overflow-hidden divide-y">
            {filtered.map((c) => (
              <div key={c.id} className="group flex items-center justify-between p-4 hover:bg-accent/30 transition-colors cursor-pointer" onClick={() => openEdit(c)}>
                <div className="min-w-0">
                  <div className="font-medium">{c.client_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.company_name || "—"} {c.email ? `· ${c.email}` : ""}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-xs text-muted-foreground">{c.phone}</div>
                  <Pencil className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            ))}
          </div>

          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent>
              <DialogHeader><DialogTitle>Edit client</DialogTitle></DialogHeader>
              {editForm && (
                <form onSubmit={update} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Client name *</Label><Input required value={editForm.client_name} onChange={e => setEditForm({...editForm, client_name: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Company</Label><Input value={editForm.company_name} onChange={e => setEditForm({...editForm, company_name: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Phone</Label><Input value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Email</Label><Input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} /></div>
                  </div>
                  <div className="space-y-2"><Label>Address</Label><Textarea rows={2} value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Notes</Label><Textarea rows={2} value={editForm.notes} onChange={e => setEditForm({...editForm, notes: e.target.value})} /></div>
                  <DialogFooter>
                    <Button variant="outline" type="button" onClick={() => setDeleteOpen(true)} className="text-destructive border-destructive/30 hover:bg-destructive/10 mr-auto">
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
                <AlertDialogTitle>Delete client?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently remove <strong>{editForm?.client_name}</strong> and cannot be undone. Quotations, invoices, and receipts linked to this client will remain.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteOpen(false)}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
