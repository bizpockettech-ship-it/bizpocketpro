ALTER TABLE public.quotations ADD COLUMN IF NOT EXISTS payment_terms text NOT NULL DEFAULT 'full';
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS balance_due_date date;