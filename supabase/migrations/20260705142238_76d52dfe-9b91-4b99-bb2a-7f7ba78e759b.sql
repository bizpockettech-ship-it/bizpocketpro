ALTER TABLE public.business_profiles
  ADD COLUMN IF NOT EXISTS quotation_template TEXT NOT NULL DEFAULT 'classic',
  ADD COLUMN IF NOT EXISTS invoice_template TEXT NOT NULL DEFAULT 'classic',
  ADD COLUMN IF NOT EXISTS receipt_template TEXT NOT NULL DEFAULT 'classic';