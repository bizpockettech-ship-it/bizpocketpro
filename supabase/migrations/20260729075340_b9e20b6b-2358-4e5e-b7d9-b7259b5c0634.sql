
ALTER TABLE public.business_profiles
  ADD COLUMN IF NOT EXISTS wa_quotation_template TEXT,
  ADD COLUMN IF NOT EXISTS wa_invoice_template TEXT,
  ADD COLUMN IF NOT EXISTS wa_receipt_template TEXT;
