-- Assertions run against a disposable PostgreSQL 17 instance.
\set ON_ERROR_STOP on

DO $catalog$
DECLARE
  n integer;
BEGIN
  IF to_regprocedure('public.is_admin()') IS NOT NULL THEN
    RAISE EXCEPTION 'legacy public.is_admin() still exists';
  END IF;
  IF has_schema_privilege('anon','cms_private','USAGE') THEN
    RAISE EXCEPTION 'anon unexpectedly has cms_private schema USAGE';
  END IF;
  IF NOT has_function_privilege('authenticated','cms_private.is_admin()','EXECUTE') THEN
    RAISE EXCEPTION 'authenticated cannot execute cms_private.is_admin()';
  END IF;
  IF has_function_privilege('anon','cms_private.is_admin()','EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute cms_private.is_admin()';
  END IF;

  SELECT count(*) INTO n
  FROM pg_policies
  WHERE schemaname='public'
    AND (coalesce(qual,'') ILIKE '%cms_private.is_admin%'
      OR coalesce(with_check,'') ILIKE '%cms_private.is_admin%');
  IF n <> 21 THEN
    RAISE EXCEPTION 'expected 21 CMS policies using private helper, got %', n;
  END IF;

  SELECT count(*) INTO n
  FROM pg_policies
  WHERE schemaname='public'
    AND 'public'=ANY(roles)
    AND (coalesce(qual,'') ILIKE '%is_admin%'
      OR coalesce(with_check,'') ILIKE '%is_admin%');
  IF n <> 0 THEN
    RAISE EXCEPTION 'found % admin policies still targeting PUBLIC', n;
  END IF;

  IF has_function_privilege('anon','public.increment_post_view(text)','EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute increment_post_view';
  END IF;
  IF has_function_privilege('authenticated','public.increment_post_view(text)','EXECUTE') THEN
    RAISE EXCEPTION 'authenticated can execute increment_post_view';
  END IF;
  IF NOT has_function_privilege('service_role','public.increment_post_view(text)','EXECUTE') THEN
    RAISE EXCEPTION 'service_role cannot execute increment_post_view';
  END IF;
  IF has_function_privilege('anon','public.store_cms_oauth_authorization_code(uuid,text,text,text,timestamp with time zone)','EXECUTE')
    OR has_function_privilege('authenticated','public.store_cms_oauth_authorization_code(uuid,text,text,text,timestamp with time zone)','EXECUTE')
    OR has_function_privilege('anon','public.consume_cms_oauth_authorization_code(uuid,text,text)','EXECUTE')
    OR has_function_privilege('authenticated','public.consume_cms_oauth_authorization_code(uuid,text,text)','EXECUTE')
  THEN
    RAISE EXCEPTION 'untrusted roles can execute CMS OAuth code RPCs';
  END IF;
  IF NOT has_function_privilege('service_role','public.store_cms_oauth_authorization_code(uuid,text,text,text,timestamp with time zone)','EXECUTE')
    OR NOT has_function_privilege('service_role','public.consume_cms_oauth_authorization_code(uuid,text,text)','EXECUTE')
  THEN
    RAISE EXCEPTION 'service_role cannot execute CMS OAuth code RPCs';
  END IF;
END
$catalog$;

BEGIN;
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claim.sub = '';
DO $anon$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.content_registry;
  IF n <> 1 THEN RAISE EXCEPTION 'anon should see exactly one published public article, got %', n; END IF;
  UPDATE public.pages SET title='anonymous write';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'anon unexpectedly updated pages'; END IF;
END
$anon$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
DO $user$
DECLARE n integer;
BEGIN
  IF (SELECT count(*) FROM public.profiles) <> 1 THEN
    RAISE EXCEPTION 'ordinary user should read only their own profile';
  END IF;
  UPDATE public.pages SET title='non-admin write';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'ordinary user unexpectedly updated pages'; END IF;
END
$user$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
DO $admin$
DECLARE n integer;
BEGIN
  IF NOT cms_private.is_admin() THEN RAISE EXCEPTION 'admin helper did not recognize admin'; END IF;
  INSERT INTO public.pages(id,slug,title,status)
    VALUES ('20000000-0000-0000-0000-000000000001','admin-created','Admin created','draft');
  UPDATE public.pages SET title='admin-updated'
    WHERE id='20000000-0000-0000-0000-000000000001';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'admin could not update pages'; END IF;
  INSERT INTO public.marketing_leads(id,email,name) VALUES ('30000000-0000-0000-0000-000000000001','lead@example.test','Admin lead');
  UPDATE public.profiles SET full_name='Admin-updated profile'
    WHERE id='00000000-0000-0000-0000-000000000002';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'admin could not update another profile'; END IF;
END
$admin$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE service_role;
SELECT public.increment_post_view('sample-public-slug');
ROLLBACK;


BEGIN;
SET LOCAL ROLE service_role;
DO $oauth_codes$
DECLARE
  issued boolean;
  challenge text;
  consumed_count integer;
  test_id uuid := '40000000-0000-0000-0000-000000000001';
BEGIN
  issued := public.store_cms_oauth_authorization_code(
    test_id,
    'test-client',
    'https://client.example/callback',
    repeat('A', 43),
    now() + interval '5 minutes'
  );
  IF NOT issued THEN RAISE EXCEPTION 'OAuth authorization code was not stored'; END IF;

  SELECT code_challenge INTO challenge
  FROM public.consume_cms_oauth_authorization_code(
    test_id,
    'different-client',
    'https://client.example/callback'
  );
  IF FOUND THEN RAISE EXCEPTION 'wrong client unexpectedly consumed OAuth code'; END IF;

  SELECT code_challenge INTO challenge
  FROM public.consume_cms_oauth_authorization_code(
    test_id,
    'test-client',
    'https://attacker.example/callback'
  );
  IF FOUND THEN RAISE EXCEPTION 'wrong redirect URI unexpectedly consumed OAuth code'; END IF;

  SELECT code_challenge INTO challenge
  FROM public.consume_cms_oauth_authorization_code(
    test_id,
    'test-client',
    'https://client.example/callback'
  );
  IF challenge <> repeat('A', 43) THEN
    RAISE EXCEPTION 'valid OAuth code was not consumed with its PKCE challenge';
  END IF;

  SELECT count(*) INTO consumed_count
  FROM public.consume_cms_oauth_authorization_code(
    test_id,
    'test-client',
    'https://client.example/callback'
  );
  IF consumed_count <> 0 THEN
    RAISE EXCEPTION 'OAuth authorization code was reusable';
  END IF;
END
$oauth_codes$;
ROLLBACK;

SELECT 'Sprint 1 PostgreSQL RLS, function ACL, and OAuth one-time-code assertions passed' AS result;
