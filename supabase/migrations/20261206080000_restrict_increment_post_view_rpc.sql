-- Restrict the legacy direct view-counter RPC to trusted server-side callers.
-- The public blog UI now increments views through the rate-limited post-view Edge Function.
-- Apply only after the migration-history reconciliation gate is satisfied.
REVOKE EXECUTE ON FUNCTION public.increment_post_view(text)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.increment_post_view(text)
  TO service_role;

COMMENT ON FUNCTION public.increment_post_view(text) IS
  'Internal counter mutation. Public requests must use the rate-limited post-view Edge Function.';
