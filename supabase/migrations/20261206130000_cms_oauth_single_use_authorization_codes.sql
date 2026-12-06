-- Persist OAuth authorization codes so they can be consumed exactly once.
-- The table stays outside exposed Data API schemas; Edge Functions use only the
-- narrowly scoped service-role RPCs below.
CREATE SCHEMA IF NOT EXISTS cms_private;
REVOKE ALL ON SCHEMA cms_private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS cms_private.oauth_authorization_codes (
  code_id uuid PRIMARY KEY,
  client_id text NOT NULL,
  redirect_uri text NOT NULL,
  code_challenge text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE cms_private.oauth_authorization_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE cms_private.oauth_authorization_codes FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.store_cms_oauth_authorization_code(
  p_code_id uuid,
  p_client_id text,
  p_redirect_uri text,
  p_code_challenge text,
  p_expires_at timestamptz
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF p_code_id IS NULL
    OR p_client_id IS NULL OR length(p_client_id) > 4096
    OR p_redirect_uri IS NULL OR length(p_redirect_uri) > 2048
    OR p_code_challenge IS NULL OR p_code_challenge !~ '^[A-Za-z0-9_-]{43}$'
    OR p_expires_at IS NULL
    OR p_expires_at <= now()
    OR p_expires_at > now() + interval '5 minutes 5 seconds'
  THEN
    RETURN false;
  END IF;

  DELETE FROM cms_private.oauth_authorization_codes
  WHERE expires_at <= now();

  INSERT INTO cms_private.oauth_authorization_codes (
    code_id, client_id, redirect_uri, code_challenge, expires_at
  ) VALUES (
    p_code_id, p_client_id, p_redirect_uri, p_code_challenge, p_expires_at
  );

  RETURN true;
EXCEPTION WHEN unique_violation THEN
  RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_cms_oauth_authorization_code(
  p_code_id uuid,
  p_client_id text,
  p_redirect_uri text
)
RETURNS TABLE(code_challenge text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  DELETE FROM cms_private.oauth_authorization_codes AS code
  WHERE code.code_id = p_code_id
    AND code.client_id = p_client_id
    AND code.redirect_uri = p_redirect_uri
    AND code.expires_at > now()
  RETURNING code.code_challenge;
$function$;

REVOKE ALL ON FUNCTION public.store_cms_oauth_authorization_code(uuid,text,text,text,timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_cms_oauth_authorization_code(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_cms_oauth_authorization_code(uuid,text,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_cms_oauth_authorization_code(uuid,text,text) TO service_role;
