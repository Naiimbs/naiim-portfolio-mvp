# Security Sprint 1 — Production rollout runbook

> Preparation only. This runbook does not authorize deployment, SQL execution, Auth changes, or PR merge. Obtain explicit owner approval before each Production change window.

## Current verified Production state

- Supabase project: `mywebsite` (`btrrvoalqzapnmvqygnp`), region `eu-west-1`.
- Edge Functions currently deployed:
  - `resource-ingest`: version 13, `verify_jwt=false`.
  - `cms-mcp`: version 6, `verify_jwt=false`.
  - `post-view`: not deployed.
  - `cms-form-submit`: not deployed.
- `public.increment_post_view(text)` is still executable by `PUBLIC`, `anon`, and `authenticated`.
- The PR branch changes the frontend to call `post-view` and `cms-form-submit`; therefore those functions must be live and smoke-tested before the frontend is switched.
- The manual VPS deployment workflow is `.github/workflows/manual-vps-deploy.yml`. It runs only when manually dispatched from `migration/react-phase-1` and its `confirm_deployment` input is true. Merging the PR does not deploy the website automatically.
- Migration history remains unreconciled. Do not run `db push`, `migration repair`, or replay the 25 legacy migrations as part of this rollout.

## Required preflight

- Public rate limits now derive the client identity from `cf-connecting-ip`, not the first `x-forwarded-for` value (which can be prepended by a caller). Missing or malformed trusted ingress metadata fails closed with `503`. Before enabling the updated endpoints, verify on the actual hosted Supabase function route that a caller-supplied forged `CF-Connecting-IP` is overwritten by ingress and that the function receives the real client address. Do not fall back to an untrusted forwarding header if this check fails. Local-function tests must supply the trusted ingress header through their test harness.
- CMS MCP OAuth dynamic registration, authorization-form POST, and token exchange read request bodies incrementally with a strict 16 KiB maximum. The authenticated MCP JSON-RPC endpoint also reads request bodies incrementally with a 1 MiB maximum. Oversized requests return `413`; malformed JSON/form requests fail with `400` (JSON-RPC parse errors retain the JSON-RPC parse-error response). These limits apply while reading the stream, including requests without a trustworthy `Content-Length`. The token endpoint also enforces RFC 7636 verifier length (43–128 characters) and allowed characters before computing the S256 challenge.

1. Confirm a fresh Production backup and a recoverable previous website image/commit.
2. Record the exact currently deployed Edge Function source versions for rollback. Do not export or expose secrets.
3. Verify required function secrets are present without printing their values. The public endpoints use the project URL, service-role key, and `INGEST_HMAC_SECRET`.
4. Confirm the deployment payloads come from the reviewed PR head and that the matching CI run is green.
5. Confirm the frontend's target branch is `migration/react-phase-1` and the manual deployment workflow is available.
6. Keep SQL migration execution and Auth configuration changes as separate, explicitly approved operations.

## Edge Function deployment order

Deploy all required Edge Functions before deploying the frontend:

1. **`resource-ingest`** — update the existing public resource/CV ingestion endpoint. Verify the current form fields remain compatible and that rate-limit dependency failures fail closed.
2. **`post-view`** — deploy the new public endpoint with `verify_jwt=false`. Verify OPTIONS/CORS, invalid slug rejection, oversized-body rejection, and a published public blog slug using an owner-approved test.
3. **`cms-form-submit`** — deploy the new public endpoint with `verify_jwt=false`. Verify OPTIONS/CORS and invalid-payload rejection first. A successful submission writes to `marketing_leads`; use a synthetic test record only with explicit Production test approval and clean it up afterward.
4. **`cms-mcp`** — before deploying the hardened OAuth implementation, apply the new single-use authorization-code migration in a separately approved SQL window (see below). Then deploy `cms-mcp` with `verify_jwt=false`. The admin-token POST is limited to five attempts per trusted client IP per ten minutes and fails closed if rate limiting is unavailable. This is a compatibility event: existing Manus OAuth client registrations will need to be re-registered/reconnected. Schedule this with the owner and complete an authorization-code + S256 PKCE token-exchange E2E test, including a second exchange attempt that must fail.

The repository's `supabase/config.toml` explicitly sets `verify_jwt=false` for these public endpoints. When deploying through an API/tool rather than the CLI, pass the same setting explicitly.

## Frontend deployment

Only after all four Edge Functions are deployed and the safe smoke tests pass:

1. Merge the reviewed PR into `migration/react-phase-1` after the owner authorizes the merge.
2. Dispatch `Manual production VPS deploy` from `migration/react-phase-1`.
3. Set `confirm_deployment=true` only after the owner authorizes this Production deployment.
4. Verify the public homepage, blog, resource pages, resource download form, CV download, and CMS form submission.
5. Verify that browser traffic calls `post-view` and `cms-form-submit`, not the old direct RPC/anonymous table insert paths.
6. Confirm the VPS workflow's existing health checks pass and inspect container logs if any route fails.

## Database changes — separate controlled window

### A. CMS MCP OAuth single-use authorization codes

The OAuth token endpoint previously accepted the same signed authorization code more than once until its five-minute expiry. The prepared migration `20261206130000_cms_oauth_single_use_authorization_codes.sql` adds a private, non-Data-API table and service-role-only RPCs that atomically consume each code once, bound to its client ID and redirect URI. Apply this migration only after migration-history reconciliation and explicit approval, and before deploying the updated `cms-mcp` function. Verify a valid code exchanges once, a replay fails, wrong-client/redirect attempts do not consume a valid code, and expired codes fail. The new table is in `cms_private`; it is not directly exposed through PostgREST. The current OAuth access token lifetime remains 90 days and there is no refresh-token rotation flow. Obtain an explicit owner decision on whether this bearer-token lifetime is acceptable before deployment, or design and test a shorter lifetime/refresh flow.

### B. Restrict `increment_post_view(text)`

Do not apply the prepared revoke migration before the frontend is live and verified; the old frontend may still call the direct RPC. After the new frontend is confirmed to use `post-view`, and after the migration path is reconciled and approved:

- Revoke EXECUTE from `PUBLIC`, `anon`, and `authenticated`.
- Grant EXECUTE to `service_role`.
- Verify anonymous and authenticated calls fail, service-role calls succeed, and the `post-view` endpoint continues to increment only published/public blog posts.

### C. Move the legacy CMS admin helper

Treat `20261206082000_move_cms_admin_predicate_to_private_schema.sql` as a separate, higher-risk database change. Its SQL/RLS behavior passed the no-cost PostgreSQL 17 synthetic-fixture rehearsal, but it has not been tested against a restored Production schema. Do not apply it until that schema-level rehearsal is complete and the Data API exposed-schema configuration is confirmed directly in the Supabase Dashboard. The owner confirmed that `cms_private` is absent from the Supabase Dashboard's exposed schemas list. Read-only SQL could not independently reveal the effective list, and `cms_private` does not yet exist in Production. After rehearsal, verify:

- Anonymous published-content reads still work.
- Authenticated profile self-read still works.
- Admin CRUD works for all affected CMS tables.
- No admin policy still depends on `public.is_admin()`.
- The `cms_private` schema is not exposed through the Supabase Data API.

### D. Auth configuration

Leaked-password protection is currently disabled. Enable it only in a separate approved change window and test signup, sign-in, and password update/reset flows. It is not part of the SQL migrations in this PR.

## Rollback principles

- If the frontend fails after deployment, use the manual VPS workflow to redeploy the previously verified `migration/react-phase-1` commit. Keep the new Edge Functions available until the old frontend is restored and confirmed healthy.
- If an Edge Function update fails, restore the exact previously captured function source/version using an owner-approved deployment. Preserve the old `cms-mcp` OAuth behavior only if a rollback is required; clients registered under the new flow may need to be registered again.
- Do not automatically reverse database ACL/RLS changes. Prepare and review a matching rollback SQL script before applying any database migration. Re-granting public EXECUTE on the view-counter RPC would reopen the known exposure.
- Stop the rollout on any failed health check, unexpected RLS denial, unexpected data write, or missing required secret. Do not continue to the next phase.

## Current blockers

- The OAuth single-use-code migration is prepared but has not been applied; it is required before deploying the updated `cms-mcp` function.
- The hosted ingress `cf-connecting-ip` spoof-resistance check has not yet been performed.
- No rehearsal against a disposable copy of the Production schema has been completed. The synthetic PostgreSQL 17 fixture rehearsal passed, but it does not emulate the full Production schema or Supabase Data API configuration.
- The Supabase migration-history discrepancy remains unresolved for the 25 legacy numbered migrations.
- The prepared RPC and CMS admin-policy migrations have not been applied.
- Auth leaked-password protection remains disabled.
- Privacy notices remain drafts pending owner facts and legal review.

**Production remains unchanged by this runbook.**
