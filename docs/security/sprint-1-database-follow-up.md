# Sprint 1 — Supabase migration reconciliation and post-view hardening

## Current production observations (read-only inspection, 2026-12-05)

Project: `mywebsite` (`btrrvoalqzapnmvqygnp`), region `eu-west-1`, PostgreSQL 17.6.1.

The remote `supabase_migrations.schema_migrations` table currently contains exactly these three records:

| Version | Name |
| --- | --- |
| `20261110072535` | `security_hardening_phase_1` |
| `20261110072557` | `function_search_path_hardening` |
| `20261122134320` | `iqra_lms_core` |

The Git branch inspected contains 25 numbered SQL files, `001_initial_cms.sql` through `025_seed_about_page_cms.sql`. These filenames do not correspond to the timestamped remote records. Do not assume that a local file is equivalent to a remote migration based only on its subject or SQL fragment.

## Safe reconciliation procedure

1. Freeze schema changes and do not run `db push`, `migration repair`, `db reset`, or `db pull` against Production while the mapping is unknown.
2. Export a fresh schema-only backup of Production and retain it outside the repository.
3. Obtain the exact SQL bodies for all three remote migration records from the source that applied them (deployment history, original SQL, or the operator who ran them). The history table stores names and versions, not the SQL bodies.
4. Inspect Git history for the origin and intended deployment order of the 25 numbered SQL files. Compare each file's effects with the live schema and the recovered remote migration SQL.
5. Create a migration mapping ledger: local file, remote version/name, objects changed, whether already present, and evidence. Mark uncertain mappings as unresolved.
6. Only after every migration is mapped, choose a baseline/recovery strategy and test it against a disposable database restored from the Production schema backup.
7. Run the current Supabase CLI migration comparison in read-only/dry-run mode first. Note that CLI v3 defaults database commands to local unless `--remote` is supplied, and hosted mutations require explicit consent.
8. Do not use `migration repair --status applied` unless the corresponding schema effects are verified as already present. Repair changes migration tracking only; it does not execute SQL.

## Post-view endpoint work in this PR

- Public blog view increments now route through the new `post-view` Edge Function.
- The endpoint accepts only syntactically valid blog slugs that resolve to a `content_registry` row with `content_type='blog'`, `status='published'`, and `visibility='public'`.
- It applies an IP HMAC rate limit through the existing service-only `check_rate_limit` RPC before incrementing.
- The endpoint calls `increment_post_view` using the server service-role client. The browser no longer calls that RPC directly.
- The request body is read incrementally and rejected above 4 KB before JSON parsing; this prevents an oversized body from being fully buffered first.

**Important limitation:** the existing database ACL still grants `EXECUTE` on `public.increment_post_view(text)` to `PUBLIC`, `anon`, and `authenticated`. The direct RPC path therefore remains available until a reviewed SQL change revokes those grants and grants execution only to `service_role`. This PR intentionally does not mutate Production or claim that the database-side restriction is complete.

Proposed SQL for the eventual reviewed migration:

```sql
REVOKE EXECUTE ON FUNCTION public.increment_post_view(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_post_view(text)
  TO service_role;
```

After the migration is applied and verified, confirm:
- `anon` and `authenticated` cannot execute the RPC;
- `service_role` can execute it;
- the `post-view` Edge Function increments only published, public blog slugs;
- rate-limit failures fail closed;
- ordinary page loads still record at most one view per browser session.

## Other SECURITY DEFINER functions

- `public.is_admin()` is used by admin RLS policies. A fresh read-only ACL/policy inspection found it executable by `PUBLIC`, `anon`, and `authenticated`; importantly, many existing admin policies on public tables still have `roles = {public}` and call `is_admin()` (including policies on `content_registry`, `pages`, `profiles`, `media`, and others). **Do not revoke `PUBLIC`/anon execution in isolation**: doing so can cause permission errors when those policies are evaluated. First migrate the affected admin policies to the intended role set (normally `TO authenticated`, with explicit `USING` and `WITH CHECK` as appropriate), verify all frontend/admin/service-role paths, and only then tighten the function ACL.
- `public.get_post_rating_summary(text)` intentionally returns only aggregate rating/count data to public readers. Keep its public execution only if this is still the desired product behavior; review its argument validation and output before changing its privileges.

No database changes were made while preparing this note.

## Investigation update — Git history and migration source recovery (2026-12-05)

The repository history and audit notes were searched for the three exact remote migration names and versions. No matching committed SQL body or commit message was found for those exact identifiers. The Supabase migration history still exposes only the version/name records; it does not provide the original SQL statements.

### Local migration artifacts found

| Local artifact | Evidence in repository | Reconciliation status |
| --- | --- | --- |
| `supabase/migrations/015_rls_security_hardening.sql` | The Phase 26.1 audit identifies this exact file and documents the intended `is_admin()`, RLS policy, and column-level grant changes. | Candidate source for part of the 2026-11-10 security work; **not proven equivalent** to `security_hardening_phase_1`. |
| `supabase/migrations/016_secure_resource_ingestion.sql` | The Phase 26.2 audit identifies this exact file and documents the rate-limit table/RPC plus revocation of direct anonymous insert grants. | Candidate source for part of the 2026-11-10 security work; **not proven equivalent** to `security_hardening_phase_1`. |
| `supabase/migrations/019_blog_engagement.sql` | Defines `increment_post_view(text)` and explicitly grants execution to `anon` and `authenticated`; public execution also follows PostgreSQL's default `PUBLIC` grant unless revoked. | Confirms why the direct RPC path remains exposed. It is not a remote migration-body match. |
| `all_migrations.sql` | A combined SQL snapshot containing the numbered CMS migrations. | Useful as a historical source snapshot, but it does not contain authenticated evidence that any of the three timestamped remote records used the same SQL. |

The Phase 26.3 and Phase 28 audit notes describe production verification of the resource-ingestion security work and refer to migrations 015/016. These are useful provenance records for the local files, but they still do not establish the exact SQL submitted under the timestamped remote migration names.

### Remote-to-local mapping ledger

| Remote version | Remote name | Current mapping | Status |
| --- | --- | --- | --- |
| `20261110072535` | `security_hardening_phase_1` | Possible overlap with local migrations 015 and 016; exact SQL body not recovered. | **UNRESOLVED** |
| `20261110072557` | `function_search_path_hardening` | No exact timestamped SQL artifact or matching commit was found. Local 015 hardens `is_admin()`, but that is not proof of equivalence. | **UNRESOLVED** |
| `20261122134320` | `iqra_lms_core` | No matching local migration file or Git commit was found in the searched repository history. | **UNRESOLVED** |

### Decision

Do not mark any of these remote records as reconciled. Do not infer that migrations 015/016 are the exact SQL bodies for the first two records, and do not synthesize a replacement for `iqra_lms_core` from its name. The safe next evidence source is the original SQL/deployment operator or a retained SQL Editor/deployment export. If that source is unavailable, proceed only with a schema-diff-based recovery plan on a disposable database restored from a fresh Production schema-only backup.

No Production changes were made during this investigation.

## Additional live ACL and RLS dependency check (read-only, 2026-12-05)

A fresh Production query confirmed these effective EXECUTE grants:

| Function | SECURITY DEFINER | EXECUTE grantees observed |
| --- | --- | --- |
| `check_rate_limit(text, integer, integer)` | Yes | `postgres`, `service_role` |
| `increment_post_view(text)` | Yes | `PUBLIC`, `anon`, `authenticated`, `postgres`, `service_role` |
| `get_post_rating_summary(text)` | Yes | `PUBLIC`, `anon`, `authenticated`, `postgres`, `service_role` |
| `is_admin()` | Yes | `PUBLIC`, `anon`, `authenticated`, `postgres`, `service_role` |

The same read-only inspection found numerous existing admin policies on public tables whose target roles are `{public}` and whose expressions call `is_admin()`. Therefore, tightening `is_admin()` privileges is **not** a standalone REVOKE task. It requires a coordinated policy migration and regression checks; the current PR does not attempt it. The dedicated `iqra_private.is_admin()` policies are separate and target `authenticated`.

The current highest-priority standalone database restriction remains `increment_post_view(text)`, whose public direct-execution path is confirmed. Its grant change must still wait for the migration-history recovery gate described above.

## Exact remote migration SQL recovered from Supabase (2026-12-05)

**Recovery result: SUCCESS.** The original SQL is stored in `supabase_migrations.schema_migrations.statements` in the Production database. This is the authoritative migration record; it is not limited to the version/name metadata. All three SQL payloads were read without changing the database and preserved verbatim in the repository under `supabase/recovered-production-migrations/` and the timestamped migration files.

The three recovered payloads were verified against the exact remote version/name records:
- `20261110072535_security_hardening_phase_1.sql`
- `20261110072557_function_search_path_hardening.sql`
- `20261122134320_iqra_lms_core.sql`

This recovery establishes the exact SQL text that was recorded remotely. It does not prove that the 25 legacy numbered local migrations are represented in the remote history or that every historical seed/data effect remains present.

## Migration effect inventory

A read-only object/data comparison was performed for all 25 legacy numbered migrations. The complete per-file evidence and uncertainty notes are recorded in the earlier revision history of this document and the working audit. The main conclusions are:

- Core CMS tables, profiles, media, projects, case studies, agent tables, MCP connection/runtime tables, pages, navigation, site settings, content registry, marketing leads, downloads, donations, rate-limit table/RPC, blog engagement objects, feedback policy, published snapshots, and inspected route/page structures are present.
- Some historical seed slugs are absent, and some later records have duplicate or zero sort order. These differences may reflect later editorial changes; they are not grounds to replay old seeds automatically.
- Local migration 008's legacy case-study rows and current registry case-study rows differ in count; exact row-level migration mapping was not proven.
- Local migrations 015/016 effects are visible in Production, but the exact source SQL is represented by the recovered timestamped records only where the SQL payloads actually match; no equivalence should be inferred from similar subject matter.
- Do not run blanket `migration repair` across the 25 files or replay them with `db push`. Any baseline strategy must be rehearsed on a disposable database with a fresh schema-only backup.

## Current Production security observations (read-only, 2026-12-06)

- `public.increment_post_view(text)` remains executable by `PUBLIC`, `anon`, and `authenticated`. The prepared ACL migration is not applied.
- `public.get_post_rating_summary(text)` remains a public aggregate API used by the blog UI; review it separately rather than changing it as part of this counter fix.
- `public.is_admin()` remains a SECURITY DEFINER helper used by legacy CMS RLS policies. A fresh catalog inventory found 18 legacy policies targeting `PUBLIC` and calling this helper, plus three authenticated admin policies.
- The prepared `cms_private` migration updates all 21 catalogued admin policies, grants schema usage/function execution to authenticated users, and removes the old helper only after policy replacement. It remains untested and unapplied.
- Supabase Auth leaked-password protection is currently disabled. Enabling it is a separate Auth configuration change that requires approval and signup/password-update regression testing.
- `resource_ingest_rate_limits` and `iqra_admin_grants` have RLS enabled without client policies; their table ACLs are limited to `postgres` and `service_role`, consistent with server-only use.
- The `iqra_private.is_admin()` helper and policies are separate from the legacy CMS helper and are not modified by the prepared CMS migration.

### Live Edge Function deployment state

Production currently reports:
- `resource-ingest`: version 13
- `cms-mcp`: version 6
- `post-view`: not deployed
- `cms-form-submit`: not deployed (confirmed by the 2026-12-06 read-only Edge Function inventory)

The PR branch contains the hardened versions, but none of the Sprint 1 changes has been deployed. After the CMS MCP OAuth update, Manus must register a new OAuth client and complete an end-to-end authorization/token test.

### Isolated rehearsal requirement

No local PostgreSQL, Docker, psql, or Supabase CLI executable is available in the connected execution environment. A prior managed Supabase Development Branch creation attempt on 2026-12-06 was rejected because the current plan did not support branching. No branch was created and no branch usage was incurred. A fresh cost quote currently reports $0.01344/hour; availability must be re-confirmed through the branch-creation action before claiming an isolated environment exists.

Continue repository-level review, CI, and read-only Production checks. Do not claim migration rehearsal without an isolated database.

### Additional live RLS policy inventory — 2026-12-06

A fresh read-only catalog query found 18 legacy CMS admin policies that call `public.is_admin()` while targeting `{public}`. They cover agent content/runtime configuration, case studies, content registry, MCP connections, media, navigation, page sections/pages, feedback, profiles, projects, section blocks, and site settings.

For the inspected tables, public-facing SELECT policies are separate from the admin `FOR ALL` policies. This supports a future coordinated change that narrows the admin policies to `authenticated` while preserving the public-read policies. However, the `profiles` admin policy also calls `is_admin()`, so converting the helper to SECURITY INVOKER would risk recursive RLS evaluation. Do not revoke or rewrite the helper in isolation. A reviewed migration must update all affected policies and function grants atomically, then verify anonymous published-content reads and authenticated admin CRUD.

### Prepared legacy admin-policy migration (not applied)

The prepared migration `supabase/migrations/20261206082000_move_cms_admin_predicate_to_private_schema.sql`:
- Creates a non-exposed `cms_private` schema and a SECURITY DEFINER `cms_private.is_admin()` helper.
- Recreates the 18 legacy PUBLIC-targeted admin policies as `TO authenticated`.
- Moves the three already-authenticated admin policies (leads, downloads, donations) to the private helper.
- Revokes public/anonymous access to the new helper and drops the old exposed `public.is_admin()` only after policy dependencies are replaced.

This is a prepared migration only and has not been applied in Production. It passed the no-cost PostgreSQL 17 synthetic-fixture rehearsal recorded below; that rehearsal is not a restored Production-schema test. Before applying, verify the API exposed-schema configuration, rehearse against a disposable copy of the Production schema (or a compatible local stack), and test public published-content reads, profile self-read, and admin CRUD across all affected tables. The separate `iqra_private.is_admin()` helper and its policies are not changed.

## Execution update — 2026-12-06 (latest code review)

- Static review found that `post-view` checked the 4 KB payload limit only after `req.text()` had fully buffered the request. Replaced it with an incremental stream reader that cancels once the limit is exceeded.
- Added tests for normal, oversized, and empty post-view request bodies.
- Updated the PR test workflow path filter to include `supabase/functions/post-view/**`; previously a change isolated to that endpoint would not trigger the PR workflow.
- Latest branch head: `503e3289faaedb0edfb9af6799d9bd0b85e8b8d6`.
- GitHub Actions push run `47636047769` completed successfully: Deno type-check, all shared Deno tests, `npm ci`, and `npm run build`.
- The migration files remain prepared only. No Production DDL, Auth configuration, Edge Function deployment, or PR merge has been performed.


## No-cost PostgreSQL rehearsal — 2026-12-06

A disposable PostgreSQL 17 service was added to the public-repository GitHub Actions workflow. Standard GitHub-hosted runners for public repositories are free under GitHub's current Actions billing policy. The test database is created for the job and discarded when the runner exits; it does not connect to Supabase Production and requires no Supabase branch.

Files:
- `supabase/tests/security_sprint_1/fixture.sql` — minimal synthetic schema, roles, auth.uid() stand-in, representative public-read/self-read policies, and the 21 legacy CMS admin policies.
- `supabase/tests/security_sprint_1/assertions.sql` — checks helper visibility/EXECUTE grants, all 21 migrated CMS policies, removal of PUBLIC-targeted admin policies, anonymous published-content reads, profile self-read, non-admin write denial, admin CRUD, and service-role-only view-counter execution.
- `.github/workflows/security-sprint-1-tests.yml` — runs both the existing Deno/frontend checks and the disposable PostgreSQL migration rehearsal; migration and fixture changes now trigger CI.

Result:
- Run `47654530371` completed successfully on 2026-12-06.
- After refining the fixture to mirror Production column types for `profiles`, `pages`, `content_registry`, and `marketing_leads`, run `47688817703` also completed successfully on 2026-12-06 (both Deno and PostgreSQL jobs passed).
- PostgreSQL 17 fixture setup passed.
- The prepared `cms_private` admin-policy migration applied successfully.
- The prepared `increment_post_view(text)` ACL migration applied successfully.
- All SQL/RLS/ACL assertions passed.
- Deno type-check, shared tests, `npm ci`, and `npm run build` also passed.

**Scope limitation:** this is a real PostgreSQL 17 execution and RLS/ACL rehearsal against a deliberately minimal fixture. It verifies SQL syntax, migration execution, role grants, and representative policy behavior. It is not a restored copy of the Production schema and does not emulate Supabase Auth internals, PostgREST/Data API exposed-schema configuration, Storage, or the deployed Edge Runtime. In particular, the Production check that `cms_private` is excluded from the Data API remains a separate release gate. Do not describe this as a complete Supabase end-to-end rehearsal.

No Production SQL, Auth configuration, or Edge Function deployment was performed by this test.


## Data API exposure investigation — 2026-12-06 (read-only)

A fresh read-only Production inspection was performed before considering the `cms_private` migration:

- `cms_private` does not currently exist in Production.
- `current_setting('pgrst.db_schemas', true)` and `current_setting('pgrst.db_extra_search_path', true)` returned `NULL`.
- No `pgrst.db_schemas` value was found in PostgreSQL role-level settings for `authenticator`, `postgres`, `anon`, or `authenticated`.
- No matching `pgrst` database setting was exposed through `pg_settings`.

**Conclusion:** the SQL inspection cannot establish the project's effective Data API exposed-schema list. These NULL/missing values are not proof that `cms_private` is excluded. The owner confirmed on 2026-12-06 that `cms_private` is absent from the Supabase Dashboard's exposed schemas list. This resolves the Dashboard configuration check based on owner confirmation. After the schema exists in an isolated environment, still verify that a Data API request selecting `cms_private` is rejected as a non-exposed schema, while ordinary `public` API operations continue to work. No schema was created and no Data API configuration was changed.

Supabase's API security guidance distinguishes schema exposure from object grants and RLS: grants control which roles can access an object, while RLS controls which rows are visible. Both must be reviewed; an internal helper schema should not be exposed merely because its function grants are restricted. Reference: https://supabase.com/docs/guides/api/securing-your-api

## Current security-advisor snapshot — 2026-12-06 (read-only)

The Supabase security checks reported:
- Three public `SECURITY DEFINER` functions executable by anonymous clients: `public.get_post_rating_summary(text)`, `public.increment_post_view(text)`, and `public.is_admin()`.
- The same three functions are executable by authenticated clients.
- Leaked-password protection is disabled.
- Two tables (`public.iqra_admin_grants` and `public.resource_ingest_rate_limits`) have RLS enabled with no client policies; their table ACLs are limited to `postgres` and `service_role`, consistent with server-only access.

The first three findings are warnings requiring function-by-function intent review. The rating-summary RPC is an intentional public aggregate API unless product requirements change. The view-counter RPC is the known direct-execution exposure addressed by the prepared ACL migration, which must wait until the new frontend and `post-view` endpoint are live. The legacy `is_admin()` function must be handled atomically with its 21 dependent policies. Leaked-password protection remains a separate Auth change requiring explicit approval and regression tests.

No Production SQL, Data API configuration, Auth setting, Edge Function, or website deployment was changed during this investigation.


## Dependency completeness check — 2026-12-06 (read-only)

A fresh PostgreSQL dependency-catalog query against `public.is_admin()` returned dependency entries for the 21 expected CMS admin policies only (24 catalog entries because several `FOR ALL` policies register separate `USING` and `WITH CHECK` expression dependencies). No additional view, trigger, or function dependency appeared in this catalog result. This supports the prepared migration's ordering of policy replacement before dropping the old helper, but does not replace a disposable Production-schema rehearsal or post-migration functional tests.

No database changes were made.


## Owner confirmation — Data API exposure — 2026-12-06

The owner confirmed that `cms_private` is **not exposed** in Supabase Dashboard → Data API → Exposed schemas. Record this as a confirmed configuration fact for rollout planning. The SQL catalog inspection itself could not independently read the effective PostgREST exposed-schema list, so the confirmation source is the owner-reviewed Dashboard setting. Runtime verification against a disposable Supabase-compatible environment remains a separate test.


## Production-shaped fixture refinement — 2026-12-06

The PostgreSQL 17 CI fixture was refined using read-only Production catalog metadata:
- `profiles.role` now uses the actual `user_role` enum and the actual `admin`, `editor`, and `viewer` labels.
- `profiles`, `pages`, `content_registry`, and `marketing_leads` now model the relevant Production column names/types and constraints more closely, including the unique lead email.
- Admin CRUD assertions now use Production column names.

This remains a focused fixture, not a full schema restore. Other policy-target tables are still deliberately minimal, and the test does not emulate Supabase Auth, PostgREST, Storage, or Edge Runtime.


## Post-view table ACL follow-up — 2026-12-06 (read-only)

A separate read-only inspection found that `public.post_views` has RLS enabled and only a public SELECT policy, but table-level ACLs also grant INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, and TRIGGER privileges to `anon` and `authenticated`. The absence of write policies currently prevents those client roles from changing rows through normal RLS-protected access. The inspected frontend engagement service reads `post_views` directly but does not write to it; view increments are routed through the Edge Function and the SECURITY DEFINER RPC.

This is a least-privilege cleanup candidate, not a confirmed current write bypass. Before changing grants, complete a repository-wide usage check and add a separate reviewed migration that preserves the required public SELECT path. It is intentionally not bundled into the current RPC ACL migration.


## Resource-ingestion review — 2026-12-06

A code review found that the resource lead/download path performed external DNS email verification before its IP rate-limit check, and several untrusted fields were trimmed without first confirming they were strings. This could allow malformed values to produce avoidable 500 responses and let requests trigger DNS lookups before the IP quota was consumed.

The PR now:
- Normalizes and type-checks required lead/download fields before downstream work.
- Rejects overlong fields and treats marketing consent as true only for the literal boolean `true`.
- Applies an HMAC-derived IP rate limit before external DNS email verification.
- Retains the hashed IP for the download audit row and keeps the existing per-email limit.
- Adds Deno tests for normalization, malformed types, required profile fields, length limits, and strict consent.

Verification: GitHub Actions run `47689275288` passed both the Deno/frontend job and the PostgreSQL migration rehearsal; PR run `47689280793` also passed both jobs.
