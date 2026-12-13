-- Add structured CRM fields to marketing_leads without replacing or removing existing data.
ALTER TABLE public.marketing_leads
    ADD COLUMN IF NOT EXISTS project_type TEXT,
    ADD COLUMN IF NOT EXISTS message TEXT,
    ADD COLUMN IF NOT EXISTS form_id TEXT,
    ADD COLUMN IF NOT EXISTS lead_status TEXT NOT NULL DEFAULT 'new',
    ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'medium',
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS next_action_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_contacted_at TIMESTAMPTZ;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'marketing_leads_lead_status_check'
          AND conrelid = 'public.marketing_leads'::regclass
    ) THEN
        ALTER TABLE public.marketing_leads
            ADD CONSTRAINT marketing_leads_lead_status_check
            CHECK (lead_status IN ('new', 'reviewing', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'archived'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'marketing_leads_priority_check'
          AND conrelid = 'public.marketing_leads'::regclass
    ) THEN
        ALTER TABLE public.marketing_leads
            ADD CONSTRAINT marketing_leads_priority_check
            CHECK (priority IN ('low', 'medium', 'high'));
    END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_marketing_leads_lead_status ON public.marketing_leads(lead_status);
CREATE INDEX IF NOT EXISTS idx_marketing_leads_priority ON public.marketing_leads(priority);
CREATE INDEX IF NOT EXISTS idx_marketing_leads_source ON public.marketing_leads(source);

-- Backfill only the newly structured fields from the existing metadata payload.
-- Existing source and every other column remain untouched.
UPDATE public.marketing_leads
SET
    message = COALESCE(
        message,
        left(COALESCE(NULLIF(btrim(metadata ->> 'message'), ''), NULLIF(btrim(metadata #>> '{fields,message}'), '')), 4000)
    ),
    project_type = COALESCE(
        project_type,
        left(COALESCE(
            NULLIF(btrim(metadata ->> 'project_type'), ''),
            NULLIF(btrim(metadata #>> '{fields,project_type}'), ''),
            NULLIF(btrim(metadata #>> '{fields,projectType}'), '')
        ), 120)
    ),
    form_id = COALESCE(
        form_id,
        left(COALESCE(NULLIF(btrim(metadata ->> 'form_id'), ''), NULLIF(btrim(metadata #>> '{fields,form_id}'), '')), 120)
    )
WHERE
    (message IS NULL AND COALESCE(NULLIF(btrim(metadata ->> 'message'), ''), NULLIF(btrim(metadata #>> '{fields,message}'), '')) IS NOT NULL)
    OR (project_type IS NULL AND COALESCE(
        NULLIF(btrim(metadata ->> 'project_type'), ''),
        NULLIF(btrim(metadata #>> '{fields,project_type}'), ''),
        NULLIF(btrim(metadata #>> '{fields,projectType}'), '')
    ) IS NOT NULL)
    OR (form_id IS NULL AND COALESCE(NULLIF(btrim(metadata ->> 'form_id'), ''), NULLIF(btrim(metadata #>> '{fields,form_id}'), '')) IS NOT NULL);
