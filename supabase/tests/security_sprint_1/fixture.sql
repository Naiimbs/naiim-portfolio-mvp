-- Disposable PostgreSQL fixture for Sprint 1 migration regression tests.
-- This is intentionally a minimal schema, not a copy of Production.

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

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  role text NOT NULL DEFAULT 'user',
  title text,
  status text,
  visibility text
);

DO $tables$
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

CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Public can read published content" ON public.content_registry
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
      'CREATE POLICY %I ON public.%I FOR ALL TO PUBLIC USING (public.is_admin()) WITH CHECK (public.is_admin())',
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
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())',
      item.policy_name, item.table_name
    );
  END LOOP;
END
$policies$;

INSERT INTO public.profiles (id, role, title) VALUES
  ('00000000-0000-0000-0000-000000000001','admin','admin profile'),
  ('00000000-0000-0000-0000-000000000002','user','ordinary profile');

INSERT INTO public.content_registry (id,title,status,visibility) VALUES
  ('10000000-0000-0000-0000-000000000001','Public article','published','public'),
  ('10000000-0000-0000-0000-000000000002','Draft article','draft','public'),
  ('10000000-0000-0000-0000-000000000003','Private article','published','private');

CREATE OR REPLACE FUNCTION public.increment_post_view(p_slug text)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$ SELECT 1; $function$;
GRANT EXECUTE ON FUNCTION public.increment_post_view(text) TO PUBLIC, anon, authenticated, service_role;
