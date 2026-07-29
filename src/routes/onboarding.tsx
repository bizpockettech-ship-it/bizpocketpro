import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { formatMYR, formatDate, generateDocNumber } from "@/lib/format";
import { generateDocumentPdf, fetchPdfContext, buildWhatsappShareUrl } from "@/lib/pdf";
import {
  ArrowLeft, ArrowRight, Building2, CheckCircle2, Download,
  FileText, MessageCircle, PartyPopper, Sparkles, UserPlus, Wrench,
} from "lucide-react";
import bizpocketIcon from "@/assets/bizpocket-icon.png.asset.json";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: OnboardingPage,
});

type StepKey = "welcome" | "business" | "client" | "service" | "quotation" | "success";

const STEP_ORDER: StepKey[] = ["business", "client", "service", "quotation"];

interface BusinessForm {
  business_name: string; owner_name: string; email: string; phone: string;
  logo_url: string; currency: string; country: string;
}
interface ClientForm { client_name: string; company_name: string; email: string; phone: string; address: string }
interface ServiceForm { name: string; description: string; unit_price: string; unit: string; tax: string }
interface QuotationForm { issue_date: string; valid_until: string; qty: string; unit_price: string; notes: string }

function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<StepKey>("welcome");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [loading, setLoading] = useState(false);

  // Persisted ids after each save
  const [clientId, setClientId] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [createdQuotation, setCreatedQuotation] = useState<any>(null);

  const [business, setBusiness] = useState<BusinessForm>({
    business_name: "", owner_name: "", email: "", phone: "",
    logo_url: "", currency: "MYR", country: "Malaysia",
  });
  const [client, setClient] = useState<ClientForm>({
    client_name: "", company_name: "", email: "", phone: "", address: "",
  });
  const [service, setService] = useState<ServiceForm>({
    name: "", description: "", unit_price: "", unit: "Per Project", tax: "0",
  });
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [quotation, setQuotation] = useState<QuotationForm>({
    issue_date: today, valid_until: in30, qty: "1", unit_price: "", notes: "",
  });

  // Hydrate from existing profile/data
  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: prof } = await supabase.from("profiles")
        .select("onboarding_completed, full_name, email").eq("id", u.user.id).maybeSingle();
      if (prof?.onboarding_completed) {
        navigate({ to: "/dashboard" });
        return;
      }
      const { data: bp } = await supabase.from("business_profiles")
        .select("business_name, owner_name, email, phone, logo_url, currency")
        .eq("user_id", u.user.id).maybeSingle();
      if (bp) {
        setBusiness((b) => ({
          ...b,
          business_name: bp.business_name || prof?.full_name || "",
          owner_name: bp.owner_name || prof?.full_name || "",
          email: bp.email || prof?.email || u.user.email || "",
          phone: bp.phone || "",
          logo_url: bp.logo_url || "",
          currency: bp.currency || "MYR",
        }));
      }
    })();
  }, [navigate]);

  const progress = useMemo(() => {
    if (step === "welcome") return 0;
    if (step === "success") return 100;
    const idx = STEP_ORDER.indexOf(step);
    return ((idx + 1) / STEP_ORDER.length) * 100;
  }, [step]);

  function go(next: StepKey, dir: 1 | -1 = 1) {
    setDirection(dir);
    setStep(next);
  }

  async function saveBusiness() {
    if (!business.business_name.trim()) { toast.error("Business name is required"); return; }
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { error } = await supabase.from("business_profiles").update({
        business_name: business.business_name,
        owner_name: business.owner_name || null,
        email: business.email || null,
        phone: business.phone || null,
        logo_url: business.logo_url || null,
        currency: business.currency || "MYR",
      }).eq("user_id", u.user.id);
      if (error) throw error;
      go("client", 1);
    } catch (e: any) { toast.error(e.message ?? "Failed to save"); }
    finally { setLoading(false); }
  }

  async function saveClient() {
    if (!client.client_name.trim()) { toast.error("Client name is required"); return; }
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      if (clientId) {
        const { error } = await supabase.from("clients").update({
          client_name: client.client_name,
          company_name: client.company_name || null,
          email: client.email || null,
          phone: client.phone || null,
          address: client.address || null,
        }).eq("id", clientId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("clients").insert({
          user_id: u.user.id,
          client_name: client.client_name,
          company_name: client.company_name || null,
          email: client.email || null,
          phone: client.phone || null,
          address: client.address || null,
        }).select("id").single();
        if (error) throw error;
        setClientId(data.id);
      }
      go("service", 1);
    } catch (e: any) { toast.error(e.message ?? "Failed to save"); }
    finally { setLoading(false); }
  }

  async function saveService() {
    if (!service.name.trim()) { toast.error("Service name is required"); return; }
    if (!service.unit_price) { toast.error("Price is required"); return; }
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      if (serviceId) {
        const { error } = await supabase.from("services").update({
          name: service.name,
          description: service.description || null,
          unit_price: Number(service.unit_price),
          category: service.unit,
          default_tax: Number(service.tax || 0),
        }).eq("id", serviceId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("services").insert({
          user_id: u.user.id,
          name: service.name,
          description: service.description || null,
          unit_price: Number(service.unit_price),
          category: service.unit,
          default_tax: Number(service.tax || 0),
          active: true,
        }).select("id").single();
        if (error) throw error;
        setServiceId(data.id);
      }
      // Prefill quotation price
      setQuotation((q) => ({ ...q, unit_price: q.unit_price || service.unit_price }));
      go("quotation", 1);
    } catch (e: any) { toast.error(e.message ?? "Failed to save"); }
    finally { setLoading(false); }
  }

  async function createQuotation() {
    if (!clientId || !serviceId) { toast.error("Missing client or service"); return; }
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const qty = Number(quotation.qty) || 1;
      const unit_price = Number(quotation.unit_price) || 0;
      const taxPct = Number(service.tax || 0);
      const subtotal = qty * unit_price;
      const tax = subtotal * (taxPct / 100);
      const total = subtotal + tax;

      const { data: bp } = await supabase.from("business_profiles")
        .select("quotation_prefix").eq("user_id", u.user.id).single();
      const { count } = await supabase.from("quotations").select("id", { count: "exact", head: true });
      const number = generateDocNumber(bp?.quotation_prefix ?? "QT", count ?? 0);

      const items = [{
        service_id: serviceId,
        name: service.name,
        description: service.description || undefined,
        qty, unit_price, tax: taxPct,
      }];

      const { data, error } = await supabase.from("quotations").insert({
        user_id: u.user.id,
        client_id: clientId,
        number,
        issue_date: quotation.issue_date,
        valid_until: quotation.valid_until,
        subtotal, discount: 0, tax, total,
        items: items as any,
        notes: quotation.notes || null,
        status: "draft",
      }).select("*").single();
      if (error) throw error;
      setCreatedQuotation(data);

      // Mark onboarding complete
      await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", u.user.id);

      // Celebrate
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      go("success", 1);
    } catch (e: any) { toast.error(e.message ?? "Failed to create quotation"); }
    finally { setLoading(false); }
  }

  async function skipOnboarding() {
    const { data: u } = await supabase.auth.getUser();
    if (u.user) {
      await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", u.user.id);
    }
    navigate({ to: "/dashboard" });
  }

  async function downloadCreatedPdf() {
    if (!createdQuotation) return;
    const { business: biz, client: cl } = await fetchPdfContext({ clientId: createdQuotation.client_id });
    generateDocumentPdf({
      type: "QUOTATION", number: createdQuotation.number,
      issue_date: createdQuotation.issue_date, due_date: createdQuotation.valid_until,
      business: biz, client: cl, items: createdQuotation.items ?? [],
      subtotal: Number(createdQuotation.subtotal), discount: 0,
      tax: Number(createdQuotation.tax), total: Number(createdQuotation.total),
      notes: createdQuotation.notes, status: createdQuotation.status,
    });
  }

  async function sendCreatedWhatsapp() {
    if (!createdQuotation) return;
    const { business: biz, client: cl } = await fetchPdfContext({ clientId: createdQuotation.client_id });
    const { shareDocumentViaWhatsapp } = await import("@/lib/pdf");
    const res = await shareDocumentViaWhatsapp({
      type: "QUOTATION", number: createdQuotation.number,
      issue_date: createdQuotation.issue_date, due_date: createdQuotation.valid_until,
      business: biz, client: cl, items: createdQuotation.items ?? [],
      subtotal: Number(createdQuotation.subtotal), discount: 0,
      tax: Number(createdQuotation.tax), total: Number(createdQuotation.total),
      notes: createdQuotation.notes, status: createdQuotation.status,
    }, { amount: Number(createdQuotation.total) });
    if (res.shared) toast.success("Shared to WhatsApp with PDF attached.");
    else if (res.downloaded) toast.success("PDF downloaded — attach it in WhatsApp.");
  }

  async function convertToInvoice() {
    if (!createdQuotation) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data: bp } = await supabase.from("business_profiles")
      .select("invoice_prefix").eq("user_id", u.user.id).single();
    const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true });
    const number = generateDocNumber(bp?.invoice_prefix ?? "INV", count ?? 0);
    const { error } = await supabase.from("invoices").insert({
      user_id: u.user.id, client_id: createdQuotation.client_id, quotation_id: createdQuotation.id,
      number, subtotal: createdQuotation.subtotal, discount: 0,
      tax: createdQuotation.tax, total: createdQuotation.total,
      items: createdQuotation.items, status: "unpaid", notes: createdQuotation.notes,
    });
    if (error) return toast.error(error.message);
    await supabase.from("quotations").update({ status: "accepted" }).eq("id", createdQuotation.id);
    toast.success(`Invoice ${number} created`);
    navigate({ to: "/invoices" });
  }

  const currentIdx = STEP_ORDER.indexOf(step);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
      {/* Decorative glow */}
      <div className="pointer-events-none absolute -top-40 -right-40 size-[480px] rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 size-[480px] rounded-full bg-primary/10 blur-3xl" />

      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Brand */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <img src={bizpocketIcon.url} alt="BizPocket" className="size-8 object-contain" />
            <span className="font-semibold tracking-tight">BizPocket</span>
          </div>
          {step !== "welcome" && step !== "success" && (
            <button onClick={skipOnboarding} className="text-xs text-muted-foreground hover:text-foreground transition">
              Skip for now
            </button>
          )}
        </div>

        {/* Progress */}
        {step !== "welcome" && step !== "success" && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
              <span>Step {currentIdx + 1} of {STEP_ORDER.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full"
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </div>
        )}

        <div className="relative">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {step === "welcome" && (
                <Card>
                  <div className="text-center py-6 sm:py-10">
                    <WelcomeIllustration />
                    <h1 className="mt-8 text-3xl sm:text-4xl font-semibold tracking-tight">
                      Welcome to BizPocket <span className="inline-block">👋</span>
                    </h1>
                    <p className="mt-3 text-muted-foreground max-w-md mx-auto">
                      Let's get everything ready so you can create your first quotation in just a few minutes.
                    </p>
                    <div className="mt-8 flex items-center justify-center gap-3">
                      <Button size="lg" className="rounded-xl px-6" onClick={() => go("business", 1)}>
                        Let's Get Started <ArrowRight className="size-4" />
                      </Button>
                    </div>
                    <button
                      onClick={skipOnboarding}
                      className="mt-4 text-xs text-muted-foreground hover:text-foreground"
                    >
                      I'll explore on my own
                    </button>
                  </div>
                </Card>
              )}

              {step === "business" && (
                <StepCard
                  icon={Building2}
                  title="Tell us about your business"
                  description="This information appears on your quotations and invoices."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Business Name" required>
                      <Input value={business.business_name}
                        onChange={(e) => setBusiness({ ...business, business_name: e.target.value })}
                        placeholder="Acme Studio" />
                    </Field>
                    <Field label="Owner Name">
                      <Input value={business.owner_name}
                        onChange={(e) => setBusiness({ ...business, owner_name: e.target.value })}
                        placeholder="Your full name" />
                    </Field>
                    <Field label="Business Email">
                      <Input type="email" value={business.email}
                        onChange={(e) => setBusiness({ ...business, email: e.target.value })}
                        placeholder="hello@yourbiz.com" />
                    </Field>
                    <Field label="Business Phone">
                      <Input value={business.phone}
                        onChange={(e) => setBusiness({ ...business, phone: e.target.value })}
                        placeholder="+60 12-345 6789" />
                    </Field>
                    <Field label="Logo URL (optional)">
                      <Input value={business.logo_url}
                        onChange={(e) => setBusiness({ ...business, logo_url: e.target.value })}
                        placeholder="https://..." />
                    </Field>
                    <Field label="Currency">
                      <Select value={business.currency} onValueChange={(v) => setBusiness({ ...business, currency: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MYR">Malaysian Ringgit (RM) — Default</SelectItem>
                          <SelectItem value="USD">US Dollar ($)</SelectItem>
                          <SelectItem value="SGD">Singapore Dollar (S$)</SelectItem>
                          <SelectItem value="EUR">Euro (€)</SelectItem>
                          <SelectItem value="GBP">British Pound (£)</SelectItem>
                          <SelectItem value="AUD">Australian Dollar (A$)</SelectItem>
                          <SelectItem value="IDR">Indonesian Rupiah (Rp)</SelectItem>
                          <SelectItem value="THB">Thai Baht (฿)</SelectItem>
                          <SelectItem value="PHP">Philippine Peso (₱)</SelectItem>
                          <SelectItem value="INR">Indian Rupee (₹)</SelectItem>
                          <SelectItem value="JPY">Japanese Yen (¥)</SelectItem>
                          <SelectItem value="CNY">Chinese Yuan (¥)</SelectItem>
                          <SelectItem value="HKD">Hong Kong Dollar (HK$)</SelectItem>
                          <SelectItem value="CAD">Canadian Dollar (C$)</SelectItem>
                          <SelectItem value="AED">UAE Dirham (د.إ)</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Country">
                      <Select value={business.country} onValueChange={(v) => setBusiness({ ...business, country: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Malaysia">🇲🇾 Malaysia (RM)</SelectItem>
                          <SelectItem value="United States">🇺🇸 United States ($)</SelectItem>
                          <SelectItem value="Singapore">🇸🇬 Singapore (S$)</SelectItem>
                          <SelectItem value="United Kingdom">🇬🇧 United Kingdom (£)</SelectItem>
                          <SelectItem value="Australia">🇦🇺 Australia (A$)</SelectItem>
                          <SelectItem value="Indonesia">🇮🇩 Indonesia (Rp)</SelectItem>
                          <SelectItem value="Thailand">🇹🇭 Thailand (฿)</SelectItem>
                          <SelectItem value="Philippines">🇵🇭 Philippines (₱)</SelectItem>
                          <SelectItem value="India">🇮🇳 India (₹)</SelectItem>
                          <SelectItem value="Japan">🇯🇵 Japan (¥)</SelectItem>
                          <SelectItem value="China">🇨🇳 China (¥)</SelectItem>
                          <SelectItem value="Hong Kong">🇭🇰 Hong Kong (HK$)</SelectItem>
                          <SelectItem value="Canada">🇨🇦 Canada (C$)</SelectItem>
                          <SelectItem value="United Arab Emirates">🇦🇪 United Arab Emirates (د.إ)</SelectItem>
                          <SelectItem value="Germany">🇩🇪 Germany (€)</SelectItem>
                          <SelectItem value="France">🇫🇷 France (€)</SelectItem>
                          <SelectItem value="Netherlands">🇳🇱 Netherlands (€)</SelectItem>
                          <SelectItem value="Ireland">🇮🇪 Ireland (€)</SelectItem>
                          <SelectItem value="Other">🌍 Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <FooterNav
                    onBack={() => go("welcome", -1)}
                    onNext={saveBusiness}
                    loading={loading}
                    nextLabel="Continue"
                  />
                </StepCard>
              )}

              {step === "client" && (
                <StepCard
                  icon={UserPlus}
                  title="Who's your first client?"
                  description="You'll be able to create quotations and invoices for this client."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Client Name" required>
                      <Input value={client.client_name}
                        onChange={(e) => setClient({ ...client, client_name: e.target.value })}
                        placeholder="Jane Tan" />
                    </Field>
                    <Field label="Company (optional)">
                      <Input value={client.company_name}
                        onChange={(e) => setClient({ ...client, company_name: e.target.value })}
                        placeholder="Acme Sdn Bhd" />
                    </Field>
                    <Field label="Email">
                      <Input type="email" value={client.email}
                        onChange={(e) => setClient({ ...client, email: e.target.value })}
                        placeholder="jane@client.com" />
                    </Field>
                    <Field label="Phone Number">
                      <Input value={client.phone}
                        onChange={(e) => setClient({ ...client, phone: e.target.value })}
                        placeholder="+60 12-345 6789" />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Address">
                        <Textarea rows={2} value={client.address}
                          onChange={(e) => setClient({ ...client, address: e.target.value })}
                          placeholder="Street, City, Postcode" />
                      </Field>
                    </div>
                  </div>
                  <FooterNav
                    onBack={() => go("business", -1)}
                    onNext={saveClient}
                    loading={loading}
                    nextLabel="Save Client"
                  />
                </StepCard>
              )}

              {step === "service" && (
                <StepCard
                  icon={Wrench}
                  title="What service do you offer?"
                  description="Create services once and reuse them in future quotations and invoices."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Field label="Service Name" required>
                        <Input value={service.name}
                          onChange={(e) => setService({ ...service, name: e.target.value })}
                          placeholder="Website Design" />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Description">
                        <Textarea rows={2} value={service.description}
                          onChange={(e) => setService({ ...service, description: e.target.value })}
                          placeholder="What's included…" />
                      </Field>
                    </div>
                    <Field label="Price (MYR)" required>
                      <Input type="number" step="0.01" min="0" value={service.unit_price}
                        onChange={(e) => setService({ ...service, unit_price: e.target.value })}
                        placeholder="1500.00" />
                    </Field>
                    <Field label="Unit">
                      <Select value={service.unit} onValueChange={(v) => setService({ ...service, unit: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Per Project">Per Project</SelectItem>
                          <SelectItem value="Per Hour">Per Hour</SelectItem>
                          <SelectItem value="Per Day">Per Day</SelectItem>
                          <SelectItem value="Per Item">Per Item</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Tax % (optional)">
                      <Input type="number" step="0.01" min="0" value={service.tax}
                        onChange={(e) => setService({ ...service, tax: e.target.value })} />
                    </Field>
                  </div>
                  <FooterNav
                    onBack={() => go("client", -1)}
                    onNext={saveService}
                    loading={loading}
                    nextLabel="Save Service"
                  />
                </StepCard>
              )}

              {step === "quotation" && (
                <StepCard
                  icon={FileText}
                  title="Create your first quotation"
                  description="Everything is pre-filled — just review and create."
                >
                  <div className="grid lg:grid-cols-[1fr_1fr] gap-6">
                    {/* Editor */}
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Issue Date">
                          <Input type="date" value={quotation.issue_date}
                            onChange={(e) => setQuotation({ ...quotation, issue_date: e.target.value })} />
                        </Field>
                        <Field label="Expiry Date">
                          <Input type="date" value={quotation.valid_until}
                            onChange={(e) => setQuotation({ ...quotation, valid_until: e.target.value })} />
                        </Field>
                      </div>
                      <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                        <div className="text-muted-foreground text-xs uppercase tracking-wide">Client</div>
                        <div className="font-medium">{client.client_name || "—"}</div>
                        {client.company_name && <div className="text-xs text-muted-foreground">{client.company_name}</div>}
                      </div>
                      <div className="rounded-xl border p-3 space-y-3">
                        <div className="font-medium text-sm">{service.name || "Service"}</div>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="Quantity">
                            <Input type="number" min="1" value={quotation.qty}
                              onChange={(e) => setQuotation({ ...quotation, qty: e.target.value })} />
                          </Field>
                          <Field label="Unit Price">
                            <Input type="number" step="0.01" min="0" value={quotation.unit_price}
                              onChange={(e) => setQuotation({ ...quotation, unit_price: e.target.value })} />
                          </Field>
                        </div>
                      </div>
                      <Field label="Notes (optional)">
                        <Textarea rows={2} value={quotation.notes}
                          onChange={(e) => setQuotation({ ...quotation, notes: e.target.value })}
                          placeholder="Thank you for your business!" />
                      </Field>
                    </div>

                    {/* Live preview */}
                    <QuotationPreview business={business} client={client} service={service} quotation={quotation} />
                  </div>
                  <FooterNav
                    onBack={() => go("service", -1)}
                    onNext={createQuotation}
                    loading={loading}
                    nextLabel="Create Quotation"
                  />
                </StepCard>
              )}

              {step === "success" && (
                <Card>
                  <div className="text-center py-8">
                    <motion.div
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 200, damping: 14 }}
                      className="mx-auto size-20 rounded-full bg-success/15 text-success grid place-items-center"
                    >
                      <PartyPopper className="size-10" />
                    </motion.div>
                    <h1 className="mt-6 text-3xl sm:text-4xl font-semibold tracking-tight">
                      Your first quotation is ready 🎉
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                      You've successfully created your first quotation.
                    </p>

                    {createdQuotation && (
                      <div className="mt-6 mx-auto max-w-sm rounded-2xl border bg-card p-4 text-left shadow-soft">
                        <div className="flex items-center justify-between">
                          <span className="text-xs uppercase text-muted-foreground tracking-wide">Quotation</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-success/15 text-success">Created</span>
                        </div>
                        <div className="mt-1 font-semibold">{createdQuotation.number}</div>
                        <div className="text-sm text-muted-foreground">{client.client_name}</div>
                        <div className="mt-3 text-2xl font-semibold text-primary">
                          {formatMYR(createdQuotation.total)}
                        </div>
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                      <Button variant="outline" onClick={downloadCreatedPdf}>
                        <Download className="size-4" /> Download PDF
                      </Button>
                      <Button variant="outline" onClick={sendCreatedWhatsapp}>
                        <MessageCircle className="size-4" /> Send by WhatsApp
                      </Button>
                    </div>

                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2">
                      <Button size="lg" className="rounded-xl px-6" onClick={() => navigate({ to: "/dashboard" })}>
                        Go to Dashboard <ArrowRight className="size-4" />
                      </Button>
                      <Button size="lg" variant="ghost" onClick={convertToInvoice}>
                        Create Invoice from this Quotation
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6 flex items-center justify-center gap-1">
          <Sparkles className="size-3" /> Your progress is auto-saved.
        </p>
      </div>
    </div>
  );
}

/* ---------------- Reusable bits ---------------- */

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border bg-card/80 backdrop-blur-xl shadow-[0_10px_60px_-15px_rgb(0_0_0_/_0.1)] p-6 sm:p-10">
      {children}
    </div>
  );
}

function StepCard({
  icon: Icon, title, description, children,
}: {
  icon: any; title: string; description: string; children: React.ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-start gap-4 mb-6">
        <div className="size-11 rounded-2xl bg-primary/10 text-primary grid place-items-center shrink-0">
          <Icon className="size-5" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
    </div>
  );
}

function FooterNav({
  onBack, onNext, loading, nextLabel,
}: { onBack: () => void; onNext: () => void; loading: boolean; nextLabel: string }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      <Button variant="ghost" onClick={onBack} disabled={loading}>
        <ArrowLeft className="size-4" /> Back
      </Button>
      <Button onClick={onNext} disabled={loading} className="rounded-xl px-5">
        {loading ? "Saving…" : nextLabel} <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}

function WelcomeIllustration() {
  return (
    <div className="relative mx-auto w-fit">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="size-32 sm:size-40 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 grid place-items-center"
      >
        <div className="relative">
          <div className="size-20 sm:size-24 rounded-2xl bg-card border shadow-soft grid place-items-center">
            <FileText className="size-10 text-primary" />
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring" }}
            className="absolute -bottom-2 -right-2 size-8 rounded-full bg-success text-white grid place-items-center shadow-lg"
          >
            <CheckCircle2 className="size-5" />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

function QuotationPreview({
  business, client, service, quotation,
}: { business: BusinessForm; client: ClientForm; service: ServiceForm; quotation: QuotationForm }) {
  const qty = Number(quotation.qty) || 0;
  const price = Number(quotation.unit_price) || 0;
  const taxPct = Number(service.tax) || 0;
  const subtotal = qty * price;
  const tax = subtotal * (taxPct / 100);
  const total = subtotal + tax;

  return (
    <div className="rounded-2xl border bg-white text-foreground shadow-soft overflow-hidden">
      <div className="h-1.5 bg-primary" />
      <div className="p-5 text-sm">
        <div className="flex items-start justify-between">
          <div>
            <div className="font-semibold">{business.business_name || "Your Business"}</div>
            <div className="text-xs text-muted-foreground">{business.email || ""}</div>
          </div>
          <div className="text-right">
            <div className="text-primary font-bold tracking-wide">QUOTATION</div>
            <div className="text-xs text-muted-foreground">{formatDate(quotation.issue_date)}</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Bill To</div>
          <div className="font-medium">{client.client_name || "—"}</div>
          {client.company_name && <div className="text-xs text-muted-foreground">{client.company_name}</div>}
        </div>
        <div className="mt-4 rounded-lg border divide-y text-xs">
          <div className="grid grid-cols-[1fr_50px_80px] px-3 py-2 bg-muted/40 text-muted-foreground">
            <span>Description</span><span className="text-right">Qty</span><span className="text-right">Amount</span>
          </div>
          <div className="grid grid-cols-[1fr_50px_80px] px-3 py-2">
            <span className="truncate">{service.name || "Service"}</span>
            <span className="text-right">{qty}</span>
            <span className="text-right">{formatMYR(subtotal)}</span>
          </div>
        </div>
        <div className="mt-3 space-y-1 text-xs">
          <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatMYR(subtotal)}</span></div>
          <div className="flex justify-between text-muted-foreground"><span>Tax</span><span>{formatMYR(tax)}</span></div>
          <div className="flex justify-between font-semibold text-base pt-2 border-t mt-2">
            <span>Total</span><span className="text-primary">{formatMYR(total)}</span>
          </div>
        </div>
        <div className="mt-3 text-[10px] text-muted-foreground">
          Valid until {formatDate(quotation.valid_until)}
        </div>
      </div>
    </div>
  );
}
