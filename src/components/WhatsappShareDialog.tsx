import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  shareDocumentViaWhatsapp,
  getWhatsappTemplate,
  renderWhatsappTemplate,
  fetchPdfContext,
} from "@/lib/pdf";

type DocType = "QUOTATION" | "INVOICE" | "RECEIPT";

export interface WhatsappShareRequest {
  type: DocType;
  clientId?: string | null;
  amount: number;
  dueDate?: string | null;
  invoiceNumber?: string | null;
  paymentMethod?: string | null;
  buildDocOpts: (business: any, client: any) => any;
}

export function WhatsappShareDialog({
  open,
  onOpenChange,
  request,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  request: WhatsappShareRequest | null;
}) {
  const [message, setMessage] = useState("");
  const [context, setContext] = useState<{ business: any; client: any } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!open || !request) return;
    setLoading(true);
    setMessage("");
    fetchPdfContext({ clientId: request.clientId }).then(({ business, client }) => {
      if (cancelled) return;
      setContext({ business, client });
      const tpl = getWhatsappTemplate(request.type, business);
      setMessage(renderWhatsappTemplate(tpl, {
        type: request.type,
        number: request.buildDocOpts(business, client).number,
        amount: request.amount,
        business,
        client,
        dueDate: request.dueDate,
        invoiceNumber: request.invoiceNumber,
        paymentMethod: request.paymentMethod,
      }));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [open, request]);

  async function handleSend() {
    if (!request || !context) return;
    setSending(true);
    try {
      const docOpts = request.buildDocOpts(context.business, context.client);
      const res = await shareDocumentViaWhatsapp(docOpts, {
        amount: request.amount,
        dueDate: request.dueDate,
        invoiceNumber: request.invoiceNumber,
        paymentMethod: request.paymentMethod,
        message,
      });
      if (res.shared) {
        toast.success(
          res.copied
            ? "PDF shared. Message copied — long-press the caption in WhatsApp and tap Paste."
            : "PDF shared to WhatsApp. Paste the message as the caption before sending.",
          { duration: 6000 }
        );
      } else if (res.downloaded) {
        toast.success(
          res.copied
            ? "PDF downloaded and message copied. Attach the PDF in WhatsApp and paste the caption."
            : "PDF downloaded — attach it in the WhatsApp chat that just opened.",
          { duration: 6000 }
        );
      }
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to share via WhatsApp");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send via WhatsApp</DialogTitle>
          <DialogDescription>
            Review and edit the message. The PDF opens in the WhatsApp share sheet and the message is copied to your clipboard — long-press the caption field and tap <b>Paste</b> before sending.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          rows={8}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={loading}
          placeholder={loading ? "Preparing message…" : ""}
          className="font-normal text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Edit the default wording in Settings → WhatsApp Message Templates.
        </p>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={sending}>Cancel</Button>
          <Button onClick={handleSend} disabled={loading || sending || !message.trim()}>
            {sending ? "Opening…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
