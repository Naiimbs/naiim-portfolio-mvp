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
