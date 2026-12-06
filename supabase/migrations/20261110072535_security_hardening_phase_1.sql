
-- Harden SECURITY DEFINER functions without changing their intended behavior.
ALTER FUNCTION public.get_post_rating_summary(text) SET search_path = '';
ALTER FUNCTION public.increment_post_view(text) SET search_path = '';

-- This is an internal event-trigger function, not a public RPC endpoint.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
  FROM PUBLIC, anon, authenticated;

-- Keep profile self-read semantics, but limit the policy to signed-in users
-- and avoid per-row re-evaluation of auth.uid().
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);
