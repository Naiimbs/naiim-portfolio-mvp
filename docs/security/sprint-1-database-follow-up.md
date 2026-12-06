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

- `public.is_admin()` is used by admin RLS policies. A fresh read-only ACL/policy inspection found it executable by `PUBLIC`, `anon`, and `authenticated`; importantly, many existing admin policies on public tables still have `roles = {public}` and call `is_admin()` (including policies on `content_registry`, `pages`, `profiles`, `media`, and others). **Do not revoke `PUBLIC`/`anon` execution in isolation**: doing so can cause permission errors when those policies are evaluated. First migrate the affected admin policies to the intended role set (normally `TO authenticated`, with explicit `USING` and `WITH CHECK` as appropriate), verify all frontend/admin/service-role paths, and only then tighten the function ACL.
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

**Recovery result: SUCCESS.** The original SQL is stored in `supabase_migrations.schema_migrations.statements` in the Production database. This is the authoritative migration record; it is not limited to the version/name metadata. All three SQL payloads were read without changing the database and preserved verbatim in the repository under `supabase/recovered-production-migrations/`.

| Remote version | Remote name | Recovered SQL | Length | Main contents |
| --- | --- | --- | ---: | --- |
| `20261110072535` | `security_hardening_phase_1` | `20261110072535_security_hardening_phase_1.sql` | 730 chars | Sets empty search_path on `get_post_rating_summary(text)` and `increment_post_view(text)`; revokes execute on internal event-trigger function `rls_auto_enable()`; replaces the profile self-read policy with an authenticated-only policy. |
| `20261110072557` | `function_search_path_hardening` | `20261110072557_function_search_path_hardening.sql` | 70 chars | Sets empty search_path on `update_updated_at_column()`. |
| `20261122134320` | `iqra_lms_core` | `20261122134320_iqra_lms_core.sql` | 36,114 chars | IQRA LMS schema, private authorization helper, grants/RLS, attempt-integrity triggers, and private Storage bucket/policies. |

The SQL payload lengths were independently checked against the database-stored lengths, and all three recovered files were fetched back from GitHub after commit with matching character counts. The exact source now exists in Git history; do not retype or reconstruct these statements.

### Corrected interpretation

The first two remote migrations are **not** equivalent to local migrations 015/016. Those local files describe a separate RLS/public-ingestion hardening phase. The exact timestamped remote SQL is now known and preserved independently, so the prior uncertainty about the contents of these three remote migration records is resolved.

### Remaining reconciliation work

Recovery of the SQL payloads does not by itself resolve the broader local/remote migration-history drift. Next, compare the three exact remote SQL payloads with the current live schema and the 25 numbered local migration files, identify duplicate/overlapping DDL and any local migration effects already present in Production, then prepare a migration mapping ledger. Continue to avoid `db push`, `migration repair`, `db reset`, or any Production DDL until that comparison and a disposable-database rehearsal are complete.

No Production schema or data was changed during recovery.

## Live schema comparison — second pass (read-only, 2026-12-05)

The recovered remote SQL was compared with the live Production catalog, including schemas, tables, functions, ACLs, triggers, RLS policies, and Storage buckets.

### Exact remote migration outcomes

| Remote migration | Live evidence | Result |
| --- | --- | --- |
| 20261110072535_security_hardening_phase_1 | get_post_rating_summary(text) and increment_post_view(text) both have empty search_path; rls_auto_enable() is executable only by postgres and service_role; profile self-read policy targets authenticated and uses (SELECT auth.uid()) = id. | MATCHES |
| 20261110072557_function_search_path_hardening | update_updated_at_column() has empty search_path; CMS timestamp triggers call it. | MATCHES |
| 20261122134320_iqra_lms_core | iqra_private schema and its private helpers exist; all IQRA tables are present in public; attempt-validation and timestamp triggers exist; iqra-course-assets bucket is private with the expected PDF/image MIME allowlist; IQRA RLS policies target authenticated. | MATCHES at object/policy level |

The three recovered SQL files are now preserved in both:
- supabase/recovered-production-migrations/ (forensic copy), and
- supabase/migrations/ (the exact remote versions in the standard migration directory).

The IQRA migration remains the same recovered payload (36,114 characters). No migration was executed during this comparison.

### Local migration effects — 25-file inventory

The remote migration history still contains only the three timestamped records above. The 25 local files 001–025 are not represented by matching history rows. The following is an effect-level comparison, not proof of the exact date or method each local file was applied.

| Local files | Live Production evidence | Assessment |
| --- | --- | --- |
| 001–007 | Core CMS, media, project, case-study, agent, MCP, page-builder, navigation, settings, and content-registry tables exist; RLS is enabled on the public tables; public read/admin policies exist. | Core effects present |
| 008–013 | Registry currently contains 11 case studies, 9 blog records, 8 pages, and 13 resources; registry fields and related CMS structures exist. | Data/model effects present; exact historical transformation not provable from current state alone |
| 014 | marketing_leads, resource_downloads, and donations exist with RLS. | Core effects present |
| 015 | Leads/downloads/donations admin policies target authenticated; donations service policy targets service_role; admin predicate uses the hardened function. | Targeted policy effects present |
| 016 | resource_ingest_rate_limits exists with RLS; check_rate_limit(text,integer,integer) is SECURITY DEFINER with empty search_path and executable only by postgres / service_role; anon cannot insert leads or downloads. | Core effects present |
| 017–018, 025 | Home, Work, and About page records exist in the CMS page registry; published snapshots exist for those pages. | Seed/content effects present; exact seed revision not proven |
| 019 | post_views, post_feedback, increment_post_view(text), and get_post_rating_summary(text) exist with RLS and expected feedback policies. | Core effects present; direct view RPC grant remains open (see below) |
| 020 | Admin can read feedback policy exists. | Effect present |
| 021 | pages.published_snapshot exists; current pages include populated snapshots. | Effect present |
| 022–023 | Blog route/canonical URL is /blog; About, Home, and Work registry routes match their expected top-level routes. | Route effects present for inspected records |
| 024 | Sort-order backfill is represented in existing non-zero values, but newer registry records (created after the migration file's 2026-10-15 commit) include zero/duplicate sort orders. | Invariant is not maintained for later inserts; investigate write path separately |

### Confirmed residual database permissions

Read-only privilege checks returned:
- anon cannot INSERT into marketing_leads or resource_downloads.
- anon cannot SELECT from resource_ingest_rate_limits.
- service_role can access the rate-limit table.
- anon and authenticated can still EXECUTE increment_post_view(text); service_role can also execute it.

The last item is the remaining direct bypass of the new post-view Edge Function. Keep the planned REVOKE/GRANT change behind the migration reconciliation gate.

### Additional policy and application follow-ups

1. Several older CMS admin policies on mcp_connections, media, navigation_items, page_sections, pages, post_feedback, profiles, projects, section_blocks, and site_settings still have target role {public} and call public.is_admin(). Do not revoke public execution of is_admin() independently. If tightening these policies, replace them with authenticated-targeted policies and regression-test admin CRUD plus public reads first.
2. The client helper submitCmsForm() currently writes directly to marketing_leads using the browser Supabase client. Production currently denies anon INSERT on that table and has no public insert policy, so any public CMS form using this helper will fail to persist until it is routed through a dedicated server-side ingestion endpoint. This is a separate functional follow-up; do not re-open anon INSERT as a workaround.
3. The local migration 024 backfill was committed on 2026-10-15. Several zero/duplicate sort-order records were created later, including records dated 2026-10-21 through 2026-11-13. This points to a later write path that can reintroduce default/duplicate values; it does not, by itself, prove migration 024 was never applied.

### Reconciliation decision

The object-level comparison supports that most local migration effects are present, but the standard migration history remains incomplete: the database records only the three timestamped remote migrations, while the repository also contains 25 legacy numbered migrations. Do not run db push or migration repair yet. Before any repair, produce a final per-file evidence ledger (including data effects for migrations 008–013 and 017–018/025), then rehearse the chosen repair on a disposable clone. The recovered remote migrations are now in the standard local directory, but this does not make the 25 legacy migrations safe to replay.

No Production schema, data, Storage, or Edge Function deployment was changed during this second pass.


### Per-file evidence ledger — refined pass (read-only, 2026-12-05)

This table separates observed live outcomes from historical execution claims. A present-day object does not prove which script created it; a missing seed may have been removed after deployment. The 25 local files still have no corresponding remote migration-history entries.

| Local file | Intended effect (from its SQL) | Live evidence | Status |
| --- | --- | --- | --- |
| 001_initial_cms.sql | Core profiles/media/projects/case-study tables, is_admin(), initial RLS policies. | Tables exist; RLS enabled; public read/admin policies exist. | EFFECTS PRESENT |
| 002_cms_public_renderer.sql | Public portfolio-media bucket and Storage policies. | portfolio-media bucket is public; public-read and admin-manage policies exist. | EFFECTS PRESENT |
| 003_agents_cms.sql | Agents, agent case studies, sections, and blocks. | All four tables exist with RLS enabled. | EFFECTS PRESENT |
| 004_agent_runtime_mcp.sql | MCP connections and agent runtime configuration. | Both tables exist with RLS; runtime config policies exist. | EFFECTS PRESENT |
| 005_mcp_connections_v2.sql | Extend MCP connection transport/auth/server metadata fields. | transport, auth_type, server_url, metadata, and other expected columns exist. | EFFECTS PRESENT |
| 006_site_cms_foundation.sql | Pages, page sections, navigation, site settings, timestamp helper/triggers. | All four tables and timestamp triggers exist; helper has empty search_path. | EFFECTS PRESENT |
| 007_cms_registry.sql | content_registry, content type/status constraints, RLS. | Registry exists; constraints include current content types/statuses; RLS enabled. | EFFECTS PRESENT |
| 008_migrate_case_study_content_to_registry.sql | Migrate legacy case-study records and their content to content_registry. | 9 legacy case_studies and 11 registry case-study records exist. | DATA OUTCOME PARTIAL / exact row mapping not yet proven |
| 009_site_cms_navigation_and_about_registry.sql | About page registry and navigation records. | About page registry row and header/footer navigation records exist. | EFFECTS PRESENT |
| 010_phase18_1_cms_integrity.sql | Allow page type, ensure About and draft Blog records, ensure header/footer navigation. | content type constraint includes page; About and draft/private Blog registry records exist; navigation records exist. | EFFECTS PRESENT |
| 011_phase19_content_operations.sql | Editorial statuses and initial blog seed records. | Status enum and registry status constraint include in_review/ready; the two seeded blog slugs in this file are absent. | SCHEMA EFFECTS PRESENT; SEED OUTCOME UNRESOLVED |
| 012_phase19_2_navigation_blog.sql | Header/footer Blog navigation. | Header and footer Blog links exist and are visible. | EFFECTS PRESENT |
| 013_resources_system.sql | Allow resource type and seed app-ui-ux-auditor. | Resource type is allowed; 13 resource records exist, but app-ui-ux-auditor seed slug is absent. | SCHEMA EFFECT PRESENT; SEED OUTCOME UNRESOLVED |
| 014_marketing_leads_downloads_donations.sql | Lead, download, donation tables and initial RLS. | All three tables exist with RLS. | EFFECTS PRESENT |
| 015_rls_security_hardening.sql | Admin policies for leads/downloads/donations, anonymous column grants, service-role donations policy. | Leads/downloads/donations admin policies target authenticated; service policy targets service_role; anon INSERT is denied. | EFFECTS PRESENT |
| 016_secure_resource_ingestion.sql | Rate-limit table/RPC, revoke anonymous lead/download writes, service-only RPC. | Table/RPC exist; RLS enabled; RPC ACL limited to postgres/service_role; anon INSERT denied. | EFFECTS PRESENT |
| 017_seed_home_page_cms.sql | Home CMS page and composite sections. | Home page is published and has 10 sections including home_hero, copilot_career, lab, home_about, and home_contact. | CONTENT EFFECTS PRESENT |
| 018_seed_work_page_cms.sql | Work CMS page and work_catalog section. | Work page is published and has one work_catalog section. | CONTENT EFFECTS PRESENT |
| 019_blog_engagement.sql | post_views/post_feedback tables and public RPCs. | Tables, RLS, both functions, public aggregate/feedback policies exist; increment RPC remains publicly executable. | EFFECTS PRESENT; ACL RISK OPEN |
| 020_feedback_admin_read.sql | Admin read policy for post_feedback. | Admin can read feedback policy exists. | EFFECT PRESENT |
| 021_page_published_snapshot.sql | pages.published_snapshot column. | Column exists; Home, Work, and About have snapshots. | EFFECT PRESENT |
| 022_fix_blog_route_sync.sql | Align Blog page and registry route to /blog. | Blog canonical URL and registry route are /blog. | EFFECT PRESENT |
| 023_fix_page_registry_routes.sql | Normalize known CMS page routes and mirrored metadata. | Home, About, Work, and Blog routes match expected paths for inspected rows. | EFFECTS PRESENT FOR INSPECTED ROWS |
| 024_normalize_registry_sort_order.sql | Backfill distinct sort_order values. | Existing non-zero values are present, but several records created after 2026-10-15 have zero/duplicate sort_order values. | HISTORICAL EFFECT NOT PROVEN; LATER WRITE-PATH REGRESSION POSSIBLE |
| 025_seed_about_page_cms.sql | About page's nine modular proposal sections. | All nine about_* sections exist; two additional sections are also present. | CONTENT EFFECTS PRESENT |

### Final migration-history interpretation

- The exact three timestamped Production migrations have matching live object-level outcomes and are now represented in the standard local migration directory.
- The 25 legacy numbered migrations are **not** in the remote migration history. Their present-day effects are mixed: many schema/policy/content outcomes are present, but migration 011 and 013 seed rows are absent, migration 008 row mapping is not proven, and migration 024's ordering invariant is not maintained for all current records.
- It is therefore unsafe to mark all 25 as applied in one blanket repair, and unsafe to replay them with db push. The correct next step is a disposable Production clone plus a migration-by-migration dry-run/repair plan that accounts for missing or subsequently edited seed content.
- No remote history repair, DDL, data edits, Storage edits, or Edge Function deployment was performed.


## Supabase Security Advisor — live Production snapshot (2026-12-05)

Read-only security issue checks completed successfully. No critical security findings were returned. The following warnings remain:

| Finding | Live evidence | Sprint 1 handling |
| --- | --- | --- |
| increment_post_view(text) callable by anon/authenticated as SECURITY DEFINER | The function writes the aggregate counter without checking whether the slug is a published public article. The frontend has been moved to the new post-view Edge Function, but the old RPC grant remains. | MUST FIX in a coordinated DB migration after isolated rehearsal. |
| is_admin() callable by anon/authenticated as SECURITY DEFINER | It only returns a boolean for the caller's auth.uid(), but multiple older RLS policies invoke it with target role {public}. | Do not revoke the grant in isolation. First replace/partition affected policies and verify public reads plus admin CRUD. |
| get_post_rating_summary(text) callable by anon/authenticated as SECURITY DEFINER | It returns only aggregate rating/count for a slug and is intentionally used by the public blog UI. | Review as an intentional public aggregate API; keep only if the public exposure is approved and its query remains limited to aggregate output. |
| Leaked password protection disabled | Supabase Auth's compromised-password check is disabled in project configuration. | Enable in Supabase Auth dashboard/configuration and test signup/password update flows; this is not a SQL migration. |

Two additional informational findings report RLS enabled without policies:
- resource_ingest_rate_limits: expected by design; ACL is limited to postgres and service_role, and the table is accessed by the service-side rate-limit RPC.
- iqra_admin_grants: expected by design; ACL is limited to postgres and service_role, and iqra_private.is_admin() checks membership without exposing the grant table to browser roles.

The IQRA private helper iqra_private.is_admin() uses auth.jwt()->app_metadata.iqra_role plus an explicit row in iqra_admin_grants, is SECURITY DEFINER, has an empty search_path, and is executable only by authenticated, postgres, and service_role. This is separate from the older public.is_admin() helper used by legacy CMS policies.

### Live Edge Function deployment state

Production currently reports:
- resource-ingest: version 13
- cms-mcp: version 6
- post-view: not deployed

The PR branch contains the hardened versions, but none of these changes has been deployed. This is intentional. After approval and deployment, Manus must register a new OAuth client and complete an end-to-end authorization/token test.

### Isolated rehearsal requirement

No local PostgreSQL, Docker, psql, or Supabase CLI executable is available in the connected execution environment. Managed Supabase Development Branch creation was attempted on 2026-12-06 after owner approval of the quoted hourly rate, but Supabase rejected it because branching is supported only on the Pro plan or above. No branch was created. Continue repository-level review, CI, and read-only Production checks; do not claim migration rehearsal without an isolated database.


## Execution update — 2026-12-06

### CI verification

The current branch head `eae4fce7fa09cd7c43d3d520b325a8933124f877` has a successful GitHub Actions run (`47552658691`). The job completed successfully for:
- Deno type-check of `cms-mcp`, `resource-ingest`, and `post-view`;
- shared Deno security-helper tests;
- `npm ci`;
- `npm run build`.

No code changes were made after this commit during the verification.

### Development-branch availability

A temporary Supabase Development Branch was requested after the owner approved the quoted hourly rate. Supabase rejected branch creation because managed branching is available only on the Pro plan or above. No branch was created and no additional hourly branch usage was started.

This is not a blocker for continuing repository-level Sprint 1 work. Continue with:
1. Static review of SQL and migration dependencies.
2. GitHub CI for Edge Function type-checks, helper tests, and frontend build.
3. Read-only Production catalog/ACL/RLS checks.
4. Documentation of exact SQL and a controlled deployment/verification runbook.

What cannot honestly be claimed without a disposable database is a successful rehearsal of the migration-history repair or the proposed `increment_post_view(text)` privilege change. Do not substitute a Production test for that rehearsal.

### Current safety boundary

- No Production SQL/DDL, migration-history repair, data changes, or Storage changes.
- No Edge Function deployment.
- No PR merge.
- The direct `increment_post_view(text)` RPC grant remains a known database-side exposure until a separately reviewed migration is applied and verified.
- The hardened `post-view` Edge Function is present in the PR but is not deployed to Production.

## Execution update — 2026-12-06 (continued)

### Additional public endpoint hardening

- Added `cms-form-submit`, a server-side endpoint for public CMS form submissions. The browser no longer inserts directly into `marketing_leads`.
- The endpoint validates email/name and payload shape, limits request bodies to 32 KB, applies HMAC-derived IP rate limiting (5 requests / 10 minutes), and fails closed if the rate-limit dependency is unavailable.
- Credential-like fields (passwords, tokens, secrets, payment-card identifiers, CVV/CVC, SSN) are excluded from persisted form metadata. Nested object values are rejected; bounded scalar and scalar-array values are retained.
- Existing marketing consent is preserved unless the visitor explicitly grants consent; client-supplied truthy strings are not treated as consent.
- Added Deno tests for valid submissions, invalid email/name, oversized field collections, credential-field exclusion, and nested-object rejection.
- Updated `submitCmsForm()` to invoke the server-side Edge Function. Added the endpoint to the Deno type-check workflow and its PR path filter.

### Additional resource-ingestion correction

- CV email syntax/domain validation now occurs before applying the per-email rate limit. Invalid or blank addresses can no longer consume the shared rate-limit bucket for an empty email identifier.

### Prepared database restriction (not applied)

- Added `supabase/migrations/20261206080000_restrict_increment_post_view_rpc.sql` to revoke direct EXECUTE from PUBLIC, anon, and authenticated, while granting service_role for the new Edge Function.
- This migration is prepared in the PR only. It has **not** been executed against Production because the 25-file migration-history discrepancy remains unresolved and no isolated rehearsal environment is available.

### CI status for the latest additions

- The earlier branch head had a successful Deno type-check, helper-test, and frontend-build run.
- A subsequent run exposed a failing CMS-form test caused by an incorrectly escaped email-validation regex. The regex was corrected, and the form validation was tightened further.
- The latest branch commits have not yet received a fresh successful Actions run. Do not treat Sprint 1 CI as green until the latest head passes the workflow.

### Remaining release gates

1. Obtain a successful CI run for the latest branch head.
2. Rehearse the migration baseline/reconciliation and the new RPC privilege migration on an isolated database. Managed Supabase branching is unavailable on the current plan; no local PostgreSQL/Docker/CLI is available.
3. Apply the SQL restriction only after the migration path is approved and explicitly authorized.
4. Review and safely reduce the legacy `public.is_admin()` SECURITY DEFINER exposure without breaking policies that currently target PUBLIC. The public aggregate rating RPC remains a separately documented intentional exposure.
5. Enable leaked-password protection in Supabase Auth and verify signup/password-update behavior.
6. Deploy `resource-ingest`, `cms-mcp`, `post-view`, and `cms-form-submit` only after explicit rollout approval; then run Manus OAuth E2E and reconnect its registered client.
7. Complete owner/legal confirmation for the EN/FR/AR privacy notices before publication.

No Production schema, data, Storage, Auth configuration, or Edge Function deployment was changed during this continuation.

### Additional live RLS policy inventory — 2026-12-06

A fresh read-only catalog query found 18 legacy CMS admin policies that call `public.is_admin()` while targeting `{public}`. They cover agent content/runtime configuration, case studies, content registry, MCP connections, media, navigation, page sections/pages, feedback, profiles, projects, section blocks, and site settings.

For the inspected tables, public-facing SELECT policies are separate from the admin `FOR ALL` policies. This supports a future coordinated change that narrows the admin policies to `authenticated` while preserving the public-read policies. However, the `profiles` admin policy also calls `is_admin()`, so converting the helper to SECURITY INVOKER would risk recursive RLS evaluation. Do not revoke or rewrite the helper in isolation. A reviewed migration must update all affected policies and function grants atomically, then verify anonymous published-content reads and authenticated admin CRUD.

### Latest code verification

GitHub Actions push run `47620652318` for branch head `9db371a8aaa8989a8d419873a752a44612b89621` completed successfully:
- Deno type-check, including the new `cms-form-submit` Edge Function.
- All shared Deno tests, including the corrected CMS-form validation and data-minimization tests.
- `npm ci`.
- `npm run build`.

The PR-triggered duplicate run was still finishing at the time of inspection; the successful push run covers the same branch head and workflow steps.

### Prepared legacy admin-policy migration (not applied)

The live dependency query confirmed that all catalogued dependencies on `public.is_admin()` are RLS policy expressions. A second prepared migration, `supabase/migrations/20261206082000_move_cms_admin_predicate_to_private_schema.sql`, now:
- Creates a non-exposed `cms_private` schema and a SECURITY DEFINER `cms_private.is_admin()` helper.
- Recreates the 18 legacy PUBLIC-targeted admin policies as `TO authenticated`.
- Moves the three already-authenticated admin policies (leads, downloads, donations) to the private helper.
- Revokes public/anonymous access to the new helper and drops the old exposed `public.is_admin()` only after policy dependencies are replaced.

This is a prepared migration only. It has not been run or rehearsed. Before applying, verify the API exposed-schema configuration, run the migration on an isolated database, and test public published-content reads, profile self-read, and admin CRUD across all affected tables. The separate `iqra_private.is_admin()` helper and its policies are not changed.
