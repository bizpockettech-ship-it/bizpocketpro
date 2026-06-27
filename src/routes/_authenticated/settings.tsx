import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["business_profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data, error } = await supabase.from("business_profiles").select("*").eq("user_id", u.user.id).single();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState<any>(null);
  useEffect(() => { if (data) setForm(data); }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const { error } = await supabase.from("business_profiles").update({
      business_name: form.business_name, owner_name: form.owner_name, phone: form.phone,
      email: form.email, website: form.website, address: form.address, ssm_number: form.ssm_number,
      tax_number: form.tax_number, bank_name: form.bank_name, bank_account_name: form.bank_account_name,
      bank_account_number: form.bank_account_number, invoice_prefix: form.invoice_prefix,
      quotation_prefix: form.quotation_prefix, receipt_prefix: form.receipt_prefix,
    }).eq("id", form.id);
    if (error) return toast.error(error.message);
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["business_profile"] });
  }

  return (
    <div>
      <PageHeader title="Settings" description="Business profile & preferences." />
      {isLoading || !form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <form onSubmit={save} className="bg-card border rounded-2xl p-6 shadow-soft space-y-6 max-w-3xl">
          <Section title="Business">
            <Field label="Business name *"><Input required value={form.business_name ?? ""} onChange={e => setForm({...form, business_name: e.target.value})} /></Field>
            <Field label="Owner name"><Input value={form.owner_name ?? ""} onChange={e => setForm({...form, owner_name: e.target.value})} /></Field>
            <Field label="Phone"><Input value={form.phone ?? ""} onChange={e => setForm({...form, phone: e.target.value})} /></Field>
            <Field label="Email"><Input type="email" value={form.email ?? ""} onChange={e => setForm({...form, email: e.target.value})} /></Field>
            <Field label="Website" full><Input value={form.website ?? ""} onChange={e => setForm({...form, website: e.target.value})} /></Field>
            <Field label="Address" full><Textarea rows={2} value={form.address ?? ""} onChange={e => setForm({...form, address: e.target.value})} /></Field>
            <Field label="SSM number"><Input value={form.ssm_number ?? ""} onChange={e => setForm({...form, ssm_number: e.target.value})} /></Field>
            <Field label="Tax number"><Input value={form.tax_number ?? ""} onChange={e => setForm({...form, tax_number: e.target.value})} /></Field>
          </Section>

          <Section title="Bank Details">
            <Field label="Bank name"><Input value={form.bank_name ?? ""} onChange={e => setForm({...form, bank_name: e.target.value})} /></Field>
            <Field label="Account name"><Input value={form.bank_account_name ?? ""} onChange={e => setForm({...form, bank_account_name: e.target.value})} /></Field>
            <Field label="Account number" full><Input value={form.bank_account_number ?? ""} onChange={e => setForm({...form, bank_account_number: e.target.value})} /></Field>
          </Section>

          <Section title="Document Numbering">
            <Field label="Quotation prefix"><Input value={form.quotation_prefix ?? ""} onChange={e => setForm({...form, quotation_prefix: e.target.value})} /></Field>
            <Field label="Invoice prefix"><Input value={form.invoice_prefix ?? ""} onChange={e => setForm({...form, invoice_prefix: e.target.value})} /></Field>
            <Field label="Receipt prefix"><Input value={form.receipt_prefix ?? ""} onChange={e => setForm({...form, receipt_prefix: e.target.value})} /></Field>
          </Section>

          <div className="pt-2"><Button type="submit">Save changes</Button></div>
        </form>
      )}
    </div>
  );
}

function Section({ title, children }: any) {
  return (
    <div>
      <h2 className="text-sm font-semibold mb-3">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}
function Field({ label, children, full }: any) {
  return <div className={`space-y-2 ${full ? "md:col-span-2" : ""}`}><Label>{label}</Label>{children}</div>;
}
