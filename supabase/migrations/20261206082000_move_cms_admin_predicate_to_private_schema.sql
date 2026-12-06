-- Move the legacy CMS admin predicate out of the exposed public API schema.
-- Narrow every legacy admin policy to authenticated users while preserving the
-- separate public-read policies on published/visible content.
-- Apply only after migration-history reconciliation and isolated regression tests.

CREATE SCHEMA IF NOT EXISTS cms_private;
REVOKE ALL ON SCHEMA cms_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA cms_private TO authenticated;

CREATE OR REPLACE FUNCTION cms_private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
  );
$function$;

REVOKE ALL ON FUNCTION cms_private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION cms_private.is_admin() TO authenticated;

-- Legacy admin policies that previously targeted PUBLIC.
DROP POLICY IF EXISTS "Admins have full access to agent case studies" ON public.agent_case_studies;
CREATE POLICY "Admins have full access to agent case studies" ON public.agent_case_studies
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to agent case study sections" ON public.agent_case_study_sections;
CREATE POLICY "Admins have full access to agent case study sections" ON public.agent_case_study_sections
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to agent_runtime_configs" ON public.agent_runtime_configs;
CREATE POLICY "Admins have full access to agent_runtime_configs" ON public.agent_runtime_configs
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to agent section blocks" ON public.agent_section_blocks;
CREATE POLICY "Admins have full access to agent section blocks" ON public.agent_section_blocks
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to agents" ON public.agents;
CREATE POLICY "Admins have full access to agents" ON public.agents
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to case studies" ON public.case_studies;
CREATE POLICY "Admins have full access to case studies" ON public.case_studies
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to sections" ON public.case_study_sections;
CREATE POLICY "Admins have full access to sections" ON public.case_study_sections
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to content registry" ON public.content_registry;
CREATE POLICY "Admins have full access to content registry" ON public.content_registry
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to mcp_connections" ON public.mcp_connections;
CREATE POLICY "Admins have full access to mcp_connections" ON public.mcp_connections
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins can manage media" ON public.media;
CREATE POLICY "Admins can manage media" ON public.media
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to navigation items" ON public.navigation_items;
CREATE POLICY "Admins have full access to navigation items" ON public.navigation_items
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to page sections" ON public.page_sections;
CREATE POLICY "Admins have full access to page sections" ON public.page_sections
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to pages" ON public.pages;
CREATE POLICY "Admins have full access to pages" ON public.pages
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admin can read feedback" ON public.post_feedback;
CREATE POLICY "Admin can read feedback" ON public.post_feedback
  FOR SELECT TO authenticated USING (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles" ON public.profiles
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to projects" ON public.projects;
CREATE POLICY "Admins have full access to projects" ON public.projects
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to blocks" ON public.section_blocks;
CREATE POLICY "Admins have full access to blocks" ON public.section_blocks
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admins have full access to site settings" ON public.site_settings;
CREATE POLICY "Admins have full access to site settings" ON public.site_settings
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

-- Admin policies already scoped to authenticated still move to the private helper.
DROP POLICY IF EXISTS "Admin full access to donations" ON public.donations;
CREATE POLICY "Admin full access to donations" ON public.donations
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admin full access to leads" ON public.marketing_leads;
CREATE POLICY "Admin full access to leads" ON public.marketing_leads
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

DROP POLICY IF EXISTS "Admin full access to downloads" ON public.resource_downloads;
CREATE POLICY "Admin full access to downloads" ON public.resource_downloads
  FOR ALL TO authenticated USING (cms_private.is_admin()) WITH CHECK (cms_private.is_admin());

-- All known dependencies were catalogued as these policies. Remove the exposed
-- helper only after every policy above has been recreated against cms_private.
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
DROP FUNCTION public.is_admin();
