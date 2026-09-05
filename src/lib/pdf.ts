import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMoney, formatDate } from "./format";

type Business = any;
type Client = any;
type Item = { name: string; description?: string; qty: number; unit_price: number; tax: number };

const BRAND = { r: 22, g: 163, b: 74 }; // #16A34A

interface DocOptions {
  type: "QUOTATION" | "INVOICE" | "RECEIPT";
  number: string;
  issue_date?: string | null;
  due_date?: string | null;
  balance_due_date?: string | null;
  business: Business | null;
  client: Client | null;
  items?: Item[];
  subtotal?: number;
  discount?: number;
  tax?: number;
  total?: number;
  amount?: number; // receipts
  amount_paid?: number;
  payment_method?: string | null;
  reference_number?: string | null;
  invoice_number?: string | null;
  notes?: string | null;
  terms?: string | null;
  status?: string | null;
}

export async function generateDocumentPdf(opts: DocOptions & { output?: "save" | "blob" }): Promise<{ blob: Blob; filename: string } | void> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 40;
  const b = opts.business ?? {};
  const cur: string = b.currency || "MYR";
  const c = opts.client ?? {};

  // Template selection
  const tplKey = opts.type === "QUOTATION" ? "quotation_template"
               : opts.type === "INVOICE"   ? "invoice_template"
               : "receipt_template";
  const template: "classic" | "modern" | "minimal" = (b?.[tplKey] || "classic");

  const logo = await loadLogoDataUrl(b.logo_url);
  const bizLines = [
    b.address, b.phone, b.email, b.website,
    b.ssm_number ? `SSM: ${b.ssm_number}` : null,
    b.tax_number ? `Tax: ${b.tax_number}` : null,
  ].filter(Boolean) as string[];
  const meta: [string, string][] = [["No.", opts.number]];
  if (opts.issue_date) meta.push(["Date", formatDate(opts.issue_date)]);
  if (opts.due_date) meta.push([opts.balance_due_date ? "Deposit due" : "Due", formatDate(opts.due_date)]);
  if (opts.balance_due_date) meta.push(["Balance due", formatDate(opts.balance_due_date)]);
  if (opts.invoice_number) meta.push(["Invoice", opts.invoice_number]);
  if (opts.status) meta.push(["Status", String(opts.status).toUpperCase()]);

  let headerBottom = 0;

  if (template === "modern") {
    // Full colored header band
    const bandH = 110;
    doc.setFillColor(BRAND.r, BRAND.g, BRAND.b);
    doc.rect(0, 0, W, bandH, "F");
    let tx = M;
    if (logo) {
      try {
        const { w, h } = fitLogo(logo.width, logo.height, 60, 44);
        doc.addImage(logo.dataUrl, logo.format, M, 24, w, h);
        tx = M + w + 12;
      } catch { /* ignore */ }
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text(b.business_name ?? "Your Business", tx, 46);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(230, 245, 232);
    bizLines.slice(0, 3).forEach((l, i) => doc.text(l, tx, 62 + i * 12));

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    doc.text(opts.type, W - M, 46, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    meta.forEach(([k, v], i) => {
      const y = 66 + i * 13;
      doc.setTextColor(210, 235, 214);
      doc.text(k, W - M - 110, y);
      doc.setTextColor(255, 255, 255);
      doc.text(v, W - M, y, { align: "right" });
    });
    headerBottom = bandH + 12;
  } else if (template === "minimal") {
    // Clean, monochrome, no accent bar
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(20, 20, 20);
    doc.text(opts.type, M, 50);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`No. ${opts.number}`, M, 66);

    let tx = W - M;
    let topY = 40;
    if (logo) {
      try {
        const { w, h } = fitLogo(logo.width, logo.height, 60, 40);
        doc.addImage(logo.dataUrl, logo.format, W - M - w, topY, w, h);
        topY += h + 6;
      } catch { /* ignore */ }
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 20, 20);
    doc.text(b.business_name ?? "Your Business", tx, topY + 8, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    bizLines.forEach((l, i) => doc.text(l, tx, topY + 22 + i * 11, { align: "right" }));

    headerBottom = Math.max(80, topY + 22 + bizLines.length * 11) + 8;
    doc.setDrawColor(30, 30, 30);
    doc.setLineWidth(1);
    doc.line(M, headerBottom - 6, W - M, headerBottom - 6);
    doc.setLineWidth(0.5);
    // add second meta lines under number if any
    if (meta.length > 1) {
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      const extra = meta.slice(1).map(([k, v]) => `${k}: ${v}`).join("   ");
      doc.text(extra, M, headerBottom - 14);
    }
  } else {
    // classic (default) — accent bar + right-aligned green title
    doc.setFillColor(BRAND.r, BRAND.g, BRAND.b);
    doc.rect(0, 0, W, 6, "F");
    let textX = M;
    if (logo) {
      try {
        const { w, h } = fitLogo(logo.width, logo.height, 70, 50);
        doc.addImage(logo.dataUrl, logo.format, M, 30, w, h);
        textX = M + w + 12;
      } catch { /* ignore */ }
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(20, 20, 20);
    doc.text(b.business_name ?? "Your Business", textX, 50);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    bizLines.forEach((l, i) => doc.text(l, textX, 66 + i * 12));

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(BRAND.r, BRAND.g, BRAND.b);
    doc.text(opts.type, W - M, 50, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    meta.forEach(([k, v], i) => {
      const y = 70 + i * 14;
      doc.setTextColor(140, 140, 140);
      doc.text(k, W - M - 110, y);
      doc.setTextColor(30, 30, 30);
      doc.text(v, W - M, y, { align: "right" });
    });
    headerBottom = Math.max(66 + bizLines.length * 12, 70 + meta.length * 14) + 14;
  }


  // Bill To
  doc.setDrawColor(230, 230, 230);
  doc.line(M, headerBottom, W - M, headerBottom);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(140, 140, 140);
  doc.text("BILL TO", M, headerBottom + 18);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 20);
  doc.text(c.client_name ?? "—", M, headerBottom + 34);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  const clientLines = [c.contact_person, c.email, c.phone, c.address].filter(Boolean) as string[];
  clientLines.forEach((l, i) => doc.text(l, M, headerBottom + 48 + i * 12));

  let y = headerBottom + 48 + clientLines.length * 12 + 16;

  // Items table (quotation/invoice)
  if (opts.items && opts.items.length) {
    autoTable(doc, {
      startY: y,
      head: [["#", "Description", "Qty", "Unit Price", "Tax %", "Amount"]],
      body: opts.items.map((it, i) => {
        const amt = it.qty * it.unit_price * (1 + (it.tax || 0) / 100);
        return [
          String(i + 1),
          it.description ? `${it.name}\n${it.description}` : it.name,
          String(it.qty),
          formatMoney(it.unit_price, cur),
          `${it.tax || 0}%`,
          formatMoney(amt, cur),
        ];
      }),
      styles: { fontSize: 9, cellPadding: 8, textColor: [40, 40, 40] },
      headStyles: { fillColor: [245, 247, 245], textColor: [60, 60, 60], fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 24 },
        2: { halign: "right", cellWidth: 40 },
        3: { halign: "right", cellWidth: 80 },
        4: { halign: "right", cellWidth: 50 },
        5: { halign: "right", cellWidth: 90 },
      },
      margin: { left: M, right: M },
      theme: "plain",
    });
    y = (doc as any).lastAutoTable.finalY + 12;

    // Totals
    const totalsX = W - M - 220;
    const row = (label: string, val: string, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(bold ? 11 : 10);
      doc.setTextColor(bold ? 20 : 90, bold ? 20 : 90, bold ? 20 : 90);
      doc.text(label, totalsX, y);
      doc.text(val, W - M, y, { align: "right" });
      y += bold ? 18 : 14;
    };
    row("Subtotal", formatMoney(opts.subtotal ?? 0, cur));
    if ((opts.discount ?? 0) > 0) row("Discount", `−${formatMoney(opts.discount ?? 0, cur)}`);
    row("Tax", formatMoney(opts.tax ?? 0, cur));
    doc.setDrawColor(220, 220, 220);
    doc.line(totalsX, y - 4, W - M, y - 4);
    y += 4;
    row("Total", formatMoney(opts.total ?? 0, cur), true);
    if (opts.amount_paid !== undefined && opts.type === "INVOICE") {
      row("Paid", formatMoney(opts.amount_paid, cur));
      const outstanding = Math.max(0, (opts.total ?? 0) - (opts.amount_paid ?? 0));
      row("Outstanding", formatMoney(outstanding, cur), true);
    }
  }

  // Receipt body
  if (opts.type === "RECEIPT") {
    doc.setFillColor(245, 250, 246);
    doc.roundedRect(M, y, W - M * 2, 90, 8, 8, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text("Amount received", M + 16, y + 26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(BRAND.r, BRAND.g, BRAND.b);
    doc.text(formatMoney(opts.amount ?? 0, cur), M + 16, y + 52);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    const info = [
      opts.invoice_number ? `For invoice ${opts.invoice_number}` : null,
      opts.payment_method ? `Method: ${opts.payment_method}` : null,
      opts.reference_number ? `Reference: ${opts.reference_number}` : null,
    ].filter(Boolean) as string[];
    info.forEach((l, i) => doc.text(l, W - M - 16, y + 26 + i * 14, { align: "right" }));
    y += 110;
  }

  // Bank details (quotations/invoices)
  if ((opts.type === "INVOICE" || opts.type === "QUOTATION") && (b.bank_name || b.bank_account_number)) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(140, 140, 140);
    doc.text("PAYMENT DETAILS", M, y + 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    const bank = [
      b.bank_name && `Bank: ${b.bank_name}`,
      b.bank_account_name && `Account name: ${b.bank_account_name}`,
      b.bank_account_number && `Account no: ${b.bank_account_number}`,
    ].filter(Boolean) as string[];
    bank.forEach((l, i) => doc.text(l, M, y + 30 + i * 13));
    y += 30 + bank.length * 13 + 8;
  }

  // Notes / terms
  const writeBlock = (label: string, text: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(140, 140, 140);
    doc.text(label, M, y + 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    const lines = doc.splitTextToSize(text, W - M * 2);
    doc.text(lines, M, y + 28);
    y += 28 + lines.length * 12 + 6;
  };
  if (opts.notes) writeBlock("NOTES", opts.notes);
  if (opts.terms) writeBlock("TERMS & CONDITIONS", opts.terms);

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(235, 235, 235);
  doc.line(M, pageH - 40, W - M, pageH - 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(`Generated by BizPocket · ${b.business_name ?? ""}`, M, pageH - 24);
  doc.text(opts.number, W - M, pageH - 24, { align: "right" });

  const filename = `${opts.type.toLowerCase()}-${opts.number}.pdf`;
  if (opts.output === "blob") {
    const blob = doc.output("blob");
    return { blob, filename };
  }
  doc.save(filename);
}

export async function shareDocumentViaWhatsapp(
  docOpts: DocOptions,
  shareOpts: { amount: number; dueDate?: string | null; message?: string; invoiceNumber?: string | null; paymentMethod?: string | null }
): Promise<{ shared: boolean; downloaded: boolean; copied: boolean }> {
  const result = await generateDocumentPdf({ ...docOpts, output: "blob" });
  if (!result) throw new Error("Failed to generate PDF");
  const { blob, filename } = result;
  const file = new File([blob], filename, { type: "application/pdf" });

  const text = shareOpts.message ?? renderWhatsappTemplate(
    getWhatsappTemplate(docOpts.type, docOpts.business),
    {
      type: docOpts.type,
      number: docOpts.number,
      amount: shareOpts.amount,
      business: docOpts.business,
      client: docOpts.client,
      dueDate: shareOpts.dueDate,
      invoiceNumber: shareOpts.invoiceNumber ?? docOpts.invoice_number ?? null,
      paymentMethod: shareOpts.paymentMethod ?? docOpts.payment_method ?? null,
    },
  );

  // WhatsApp ignores the `text` field when a file is shared via Web Share API,
  // so copy the message to the clipboard first — the user long-presses "Paste"
  // as the caption on the WhatsApp attachment screen.
  let copied = false;
  try {
    if (typeof navigator !== "undefined" && (navigator as any).clipboard?.writeText) {
      await (navigator as any).clipboard.writeText(text);
      copied = true;
    }
  } catch { /* ignore */ }

  const phone = sanitizePhone(docOpts.client?.phone);
  const encoded = encodeURIComponent(text);
  const waUrl = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;

  function downloadPdf() {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  const nav: any = typeof navigator !== "undefined" ? navigator : null;

  // When we know the client's phone number, go straight to their WhatsApp
  // chat (wa.me deep link) with the message prefilled, and hand them the PDF
  // to attach — this skips the OS share sheet's contact picker entirely.
  if (phone) {
    downloadPdf();
    window.open(waUrl, "_blank", "noopener");
    return { shared: false, downloaded: true, copied };
  }

  // No phone on file: fall back to the native share sheet so the user can
  // pick a contact manually, then open wa.me with the prefilled message.
  if (nav?.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], text, title: filename });
      try { window.open(waUrl, "_blank", "noopener"); } catch { /* ignore */ }
      return { shared: true, downloaded: false, copied };
    } catch (e: any) {
      if (e?.name === "AbortError") return { shared: false, downloaded: false, copied };
    }
  }

  downloadPdf();
  window.open(waUrl, "_blank", "noopener");
  return { shared: false, downloaded: true, copied };
}

export async function shareDocumentViaEmail(
  docOpts: DocOptions,
  shareOpts: { amount: number; dueDate?: string | null; invoiceNumber?: string | null; paymentMethod?: string | null }
): Promise<{ downloaded: boolean; hasRecipient: boolean }> {
  const result = await generateDocumentPdf({ ...docOpts, output: "blob" });
  if (!result) throw new Error("Failed to generate PDF");
  const { blob, filename } = result;

  const message = renderWhatsappTemplate(
    getWhatsappTemplate(docOpts.type, docOpts.business),
    {
      type: docOpts.type,
      number: docOpts.number,
      amount: shareOpts.amount,
      business: docOpts.business,
      client: docOpts.client,
      dueDate: shareOpts.dueDate,
      invoiceNumber: shareOpts.invoiceNumber ?? docOpts.invoice_number ?? null,
      paymentMethod: shareOpts.paymentMethod ?? docOpts.payment_method ?? null,
    },
  );

  const bizName = docOpts.business?.business_name ?? "BizPocket";
  const label = docOpts.type.charAt(0) + docOpts.type.slice(1).toLowerCase();
  const subject = `${label} ${docOpts.number} from ${bizName}`;
  const body = `${message}\n\n(Please find the PDF attached.)`;

  // Download the PDF so the user can attach it — mailto: cannot carry attachments.
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);

  const to = (docOpts.client?.email ?? "").trim();
  window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { downloaded: true, hasRecipient: !!to };
}

export const DEFAULT_WA_TEMPLATES = {
  QUOTATION: "Hi {contact_person},\n\nPlease find your quotation {number} for {amount} from {business_name} attached.\n\nThank you!",
  INVOICE: "Hi {contact_person},\n\nPlease find invoice {number} for {amount} from {business_name} attached.{due_line}\n\nThank you!",
  RECEIPT: "Hi {contact_person},\n\nAttached is your receipt {number} for {amount} received by {business_name}.{invoice_line}\n\nThank you!",
} as const;

export function getWhatsappTemplate(
  type: "QUOTATION" | "INVOICE" | "RECEIPT",
  business: any,
): string {
  const key = type === "QUOTATION" ? "wa_quotation_template"
            : type === "INVOICE"   ? "wa_invoice_template"
            : "wa_receipt_template";
  const t = (business?.[key] ?? "").trim?.() ?? "";
  return t || DEFAULT_WA_TEMPLATES[type];
}

export function renderWhatsappTemplate(
  template: string,
  ctx: {
    type: "QUOTATION" | "INVOICE" | "RECEIPT";
    number: string;
    amount: number;
    business?: any;
    client?: any;
    dueDate?: string | null;
    invoiceNumber?: string | null;
    paymentMethod?: string | null;
  }
): string {
  const cur: string = ctx.business?.currency || "MYR";
  const contact = ctx.client?.contact_person || ctx.client?.client_name || "there";
  const clientName = ctx.client?.client_name || contact;
  const biz = ctx.business?.business_name || "us";
  const dueStr = ctx.dueDate ? formatDate(ctx.dueDate) : "";
  const dueLine = ctx.dueDate ? `\nDue date: ${dueStr}` : "";
  const invLine = ctx.invoiceNumber ? `\nFor invoice: ${ctx.invoiceNumber}` : "";
  const map: Record<string, string> = {
    "{contact_person}": contact,
    "{client_name}": clientName,
    "{business_name}": biz,
    "{number}": ctx.number,
    "{amount}": formatMoney(ctx.amount, cur),
    "{due_date}": dueStr,
    "{due_line}": dueLine,
    "{invoice_number}": ctx.invoiceNumber ?? "",
    "{invoice_line}": invLine,
    "{payment_method}": ctx.paymentMethod ?? "",
  };
  return Object.entries(map).reduce((s, [k, v]) => s.split(k).join(v), template);
}


function sanitizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  let s = raw.replace(/[^\d+]/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("00")) s = s.slice(2);
  if (s.startsWith("0")) s = "60" + s.slice(1); // Malaysian default
  return s || null;
}

export function buildWhatsappShareUrl(opts: {
  type: "QUOTATION" | "INVOICE" | "RECEIPT";
  number: string;
  amount: number;
  business?: any;
  client?: any;
  dueDate?: string | null;
}) {
  const phone = sanitizePhone(opts.client?.phone);
  const greeting = opts.client?.contact_person || opts.client?.client_name || "there";
  const biz = opts.business?.business_name || "us";
  const cur: string = opts.business?.currency || "MYR";
  const label = opts.type.charAt(0) + opts.type.slice(1).toLowerCase();
  const lines = [
    `Hi ${greeting},`,
    "",
    opts.type === "RECEIPT"
      ? `Please find your ${label.toLowerCase()} ${opts.number} for ${formatMoney(opts.amount, cur)} from ${biz} attached.`
      : `Please find ${label.toLowerCase()} ${opts.number} for ${formatMoney(opts.amount, cur)} from ${biz} attached.`,
    opts.dueDate ? `Due date: ${formatDate(opts.dueDate)}` : "",
    "",
    "Thank you!",
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join("\n"));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export async function fetchPdfContext(opts: { clientId?: string | null }) {
  const { data: u } = await (await import("@/integrations/supabase/client")).supabase.auth.getUser();
  const { supabase } = await import("@/integrations/supabase/client");
  const [bp, cl] = await Promise.all([
    u.user ? supabase.from("business_profiles").select("*").eq("user_id", u.user.id).maybeSingle() : Promise.resolve({ data: null }),
    opts.clientId ? supabase.from("clients").select("*").eq("id", opts.clientId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return { business: (bp as any).data, client: (cl as any).data };
}

function fitLogo(w: number, h: number, maxW: number, maxH: number) {
  const r = Math.min(maxW / w, maxH / h, 1);
  return { w: w * r, h: h * r };
}

async function loadLogoDataUrl(logoPath?: string | null): Promise<{ dataUrl: string; format: "PNG" | "JPEG" | "WEBP"; width: number; height: number } | null> {
  if (!logoPath) return null;
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    let blob: Blob | null = null;
    if (/^https?:\/\//i.test(logoPath)) {
      const res = await fetch(logoPath);
      if (!res.ok) return null;
      blob = await res.blob();
    } else {
      const { data, error } = await supabase.storage.from("business-logos").download(logoPath);
      if (error || !data) return null;
      blob = data;
    }
    const dataUrl: string = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob!);
    });
    const type = (blob.type || "").toLowerCase();
    const format: "PNG" | "JPEG" | "WEBP" =
      type.includes("jpeg") || type.includes("jpg") ? "JPEG" : type.includes("webp") ? "WEBP" : "PNG";
    const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth || 200, height: img.naturalHeight || 200 });
      img.onerror = reject;
      img.src = dataUrl;
    });
    return { dataUrl, format, ...dims };
  } catch {
    return null;
  }
}


