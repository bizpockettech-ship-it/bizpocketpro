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
import { Plus, Package, Search } from "lucide-react";
import { toast } from "sonner";
import { formatMYR } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/services")({
  component: ServicesPage,
});

function ServicesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", unit_price: "", category: "", default_tax: "0" });

  const { data, isLoading } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").order("created_at", { ascending: false });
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
            <div key={s.id} className="flex items-center justify-between p-4 hover:bg-accent/30">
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
