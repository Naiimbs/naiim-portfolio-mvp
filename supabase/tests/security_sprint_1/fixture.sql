-- Disposable PostgreSQL fixture for Sprint 1 migration regression tests.
-- The four exercised tables below mirror the relevant Production column types
-- and constraints; the remaining policy-target tables are intentionally minimal.
-- This is still a focused fixture, not a full Production schema dump.

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN EXECUTE 'CREATE ROLE anon NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN EXECUTE 'CREATE ROLE authenticated NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN EXECUTE 'CREATE ROLE service_role NOLOGIN BYPASSRLS'; END IF;
END
$roles$;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;

CREATE TYPE public.user_role AS ENUM ('admin', 'editor', 'viewer');
CREATE TYPE public.content_status AS ENUM ('draft', 'in_review', 'ready', 'published', 'archived');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  full_name text,
  role public.user_role NOT NULL DEFAULT 'viewer',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.content_registry (
  id uuid PRIMARY KEY,
  slug text NOT NULL,
  content_type text NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  visibility text NOT NULL DEFAULT 'public',
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  public_route text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pages (
  id uuid PRIMARY KEY,
  slug text NOT NULL,
  title text NOT NULL,
  status public.content_status NOT NULL DEFAULT 'draft',
  template text DEFAULT 'default',
  seo_title text,
  seo_description text,
  canonical_url text,
  og_image_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  published_snapshot jsonb
);

CREATE TABLE public.marketing_leads (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  role text,
  company text,
  marketing_consent boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  source text DEFAULT 'resource_download',
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $tables$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'agent_case_studies','agent_case_study_sections','agent_runtime_configs',
    'agent_section_blocks','agents','case_studies','case_study_sections',
    'mcp_connections','media','navigation_items','page_sections',
    'post_feedback','projects','section_blocks','site_settings',
    'donations','resource_downloads'
  ] LOOP
    EXECUTE format(
      'CREATE TABLE public.%I (id uuid PRIMARY KEY, title text, status text, visibility text)',
      table_name
    );
  END LOOP;
END
$tables$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DO $enable_rls$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'agent_case_studies','agent_case_study_sections','agent_runtime_configs',
    'agent_section_blocks','agents','case_studies','case_study_sections',
    'content_registry','mcp_connections','media','navigation_items',
    'page_sections','pages','post_feedback','projects','section_blocks',
    'site_settings','donations','marketing_leads','resource_downloads'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END
$enable_rls$;

CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Public can read published public registry entries" ON public.content_registry
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND visibility = 'public');

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$function$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO PUBLIC;

DO $policies$
DECLARE
  item record;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('agent_case_studies','Admins have full access to agent case studies'),
    ('agent_case_study_sections','Admins have full access to agent case study sections'),
    ('agent_runtime_configs','Admins have full access to agent_runtime_configs'),
    ('agent_section_blocks','Admins have full access to agent section blocks'),
    ('agents','Admins have full access to agents'),
    ('case_studies','Admins have full access to case studies'),
    ('case_study_sections','Admins have full access to sections'),
    ('content_registry','Admins have full access to content registry'),
    ('mcp_connections','Admins have full access to mcp_connections'),
    ('media','Admins can manage media'),
    ('navigation_items','Admins have full access to navigation items'),
    ('page_sections','Admins have full access to page sections'),
    ('pages','Admins have full access to pages'),
    ('profiles','Admins have full access to profiles'),
    ('projects','Admins have full access to projects'),
    ('section_blocks','Admins have full access to blocks'),
    ('site_settings','Admins have full access to site settings')
  ) AS p(table_name, policy_name) LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO PUBLIC USING (public.is_admin())',
      item.policy_name, item.table_name
    );
  END LOOP;

  EXECUTE 'CREATE POLICY "Admin can read feedback" ON public.post_feedback FOR SELECT TO PUBLIC USING (public.is_admin())';

  FOR item IN SELECT * FROM (VALUES
    ('donations','Admin full access to donations'),
    ('marketing_leads','Admin full access to leads'),
    ('resource_downloads','Admin full access to downloads')
  ) AS p(table_name, policy_name) LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin())',
      item.policy_name, item.table_name
    );
  END LOOP;
END
$policies$;

INSERT INTO public.profiles (id, email, full_name, role) VALUES
  ('00000000-0000-0000-0000-000000000001','admin@example.test','Admin User','admin'),
  ('00000000-0000-0000-0000-000000000002','user@example.test','Ordinary User','viewer');

INSERT INTO public.post_feedback (id,title,status,visibility) VALUES
  ('60000000-0000-0000-0000-000000000001','Seeded feedback','new','private');

INSERT INTO public.content_registry (id,slug,content_type,title,status,visibility) VALUES
  ('10000000-0000-0000-0000-000000000001','public-article','blog','Public article','published','public'),
  ('10000000-0000-0000-0000-000000000002','draft-article','blog','Draft article','draft','public'),
  ('10000000-0000-0000-0000-000000000003','private-article','blog','Private article','published','private');

CREATE OR REPLACE FUNCTION public.increment_post_view(p_slug text)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$ SELECT 1::bigint; $function$;
GRANT EXECUTE ON FUNCTION public.increment_post_view(text) TO PUBLIC, anon, authenticated, service_role;
