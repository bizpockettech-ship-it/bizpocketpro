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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { setCurrency } from "@/lib/currency";
import { TemplatePreview } from "@/components/TemplatePreview";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const TEMPLATES: { id: "classic" | "modern" | "minimal"; name: string; desc: string }[] = [
  { id: "classic", name: "Classic", desc: "Accent bar with clean typography" },
  { id: "modern",  name: "Modern",  desc: "Bold colored header band" },
  { id: "minimal", name: "Minimal", desc: "Monochrome, distraction-free" },
];


const CURRENCIES = [
  { code: "MYR", label: "Malaysian Ringgit (RM)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "SGD", label: "Singapore Dollar (S$)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "AUD", label: "Australian Dollar (A$)" },
  { code: "IDR", label: "Indonesian Rupiah (Rp)" },
  { code: "THB", label: "Thai Baht (฿)" },
  { code: "PHP", label: "Philippine Peso (₱)" },
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
  { code: "CNY", label: "Chinese Yuan (¥)" },
  { code: "HKD", label: "Hong Kong Dollar (HK$)" },
  { code: "CAD", label: "Canadian Dollar (C$)" },
  { code: "AED", label: "UAE Dirham (د.إ)" },
];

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

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!form?.logo_url) { setLogoPreview(null); return; }
      const { data } = await supabase.storage.from("business-logos").createSignedUrl(form.logo_url, 300);
      if (!cancelled) setLogoPreview(data?.signedUrl ?? null);
    }
    load();
    return () => { cancelled = true; };
  }, [form?.logo_url]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const { error } = await supabase.from("business_profiles").update({
      business_name: form.business_name, owner_name: form.owner_name, phone: form.phone,
      email: form.email, website: form.website, address: form.address, ssm_number: form.ssm_number,
      tax_number: form.tax_number, bank_name: form.bank_name, bank_account_name: form.bank_account_name,
      bank_account_number: form.bank_account_number, invoice_prefix: form.invoice_prefix,
      quotation_prefix: form.quotation_prefix, receipt_prefix: form.receipt_prefix,
      logo_url: form.logo_url, currency: form.currency || "MYR",
      quotation_template: form.quotation_template || "classic",
      invoice_template: form.invoice_template || "classic",
      receipt_template: form.receipt_template || "classic",

    }).eq("id", form.id);
    if (error) return toast.error(error.message);
    setCurrency(form.currency || "MYR");
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["business_profile"] });
  }

  async function uploadLogo(file: File) {
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file");
    if (file.size > 2 * 1024 * 1024) return toast.error("Logo must be under 2MB");
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${u.user.id}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("business-logos").upload(path, file, { upsert: true, contentType: file.type });
    if (error) return toast.error(error.message);
    const oldPath = form.logo_url;
    const { error: dbErr } = await supabase.from("business_profiles").update({ logo_url: path }).eq("id", form.id);
    if (dbErr) return toast.error(dbErr.message);
    if (oldPath && oldPath !== path) await supabase.storage.from("business-logos").remove([oldPath]);
    setForm({ ...form, logo_url: path });
    qc.invalidateQueries({ queryKey: ["business_profile"] });
    toast.success("Logo updated");
  }

  async function removeLogo() {
    if (!form?.logo_url) return;
    await supabase.storage.from("business-logos").remove([form.logo_url]);
    await supabase.from("business_profiles").update({ logo_url: null }).eq("id", form.id);
    setForm({ ...form, logo_url: null });
    qc.invalidateQueries({ queryKey: ["business_profile"] });
    toast.success("Logo removed");
  }

  return (
    <div>
      <PageHeader title="Settings" description="Business profile & preferences." />
      {isLoading || !form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <form onSubmit={save} className="bg-card border rounded-2xl p-6 shadow-soft space-y-6 max-w-3xl">
          <Section title="Brand">
            <div className="md:col-span-2 flex items-center gap-4">
              <div className="size-20 rounded-xl border bg-muted/40 flex items-center justify-center overflow-hidden">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo" className="size-full object-contain" />
                ) : (
                  <span className="text-xs text-muted-foreground">No logo</span>
                )}
              </div>
              <div className="space-y-2">
                <input
                  id="logo-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])}
                />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => document.getElementById("logo-input")?.click()}>
                    {form.logo_url ? "Replace logo" : "Upload logo"}
                  </Button>
                  {form.logo_url && (
                    <Button type="button" variant="ghost" onClick={removeLogo}>Remove</Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">PNG, JPG or WEBP, up to 2MB. Appears on quotations, invoices, and receipts.</p>
              </div>
            </div>
          </Section>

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

          <Section title="Currency">
            <Field label="Default currency" full>
              <Select value={form.currency ?? "MYR"} onValueChange={(v) => setForm({ ...form, currency: v })}>
                <SelectTrigger><SelectValue placeholder="Select currency" /></SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(c => (
                    <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Used on quotations, invoices, and receipts. Default is MYR (RM).</p>
            </Field>
          </Section>



          <div>
            <h2 className="text-sm font-semibold mb-1">Document Templates</h2>
            <p className="text-xs text-muted-foreground mb-4">Choose a design for each document type. Preview updates instantly; click Save changes to apply.</p>
            <div className="space-y-6">
              {(["QUOTATION","INVOICE","RECEIPT"] as const).map((type) => {
                const key = type === "QUOTATION" ? "quotation_template" : type === "INVOICE" ? "invoice_template" : "receipt_template";
                const current = form[key] ?? "classic";
                return (
                  <div key={type}>
                    <div className="text-sm font-medium mb-2 capitalize">{type.toLowerCase()}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {TEMPLATES.map(t => {
                        const selected = current === t.id;
                        return (
                          <button
                            type="button"
                            key={t.id}
                            onClick={() => setForm({ ...form, [key]: t.id })}
                            className={cn(
                              "text-left rounded-xl border p-3 transition hover:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30",
                              selected ? "border-primary ring-2 ring-primary/30 bg-primary/5" : "border-border"
                            )}
                          >
                            <TemplatePreview variant={t.id} docType={type} />
                            <div className="mt-2 flex items-center justify-between">
                              <div>
                                <div className="text-sm font-medium">{t.name}</div>
                                <div className="text-xs text-muted-foreground">{t.desc}</div>
                              </div>
                              {selected && <Check className="h-4 w-4 text-primary shrink-0" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>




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
