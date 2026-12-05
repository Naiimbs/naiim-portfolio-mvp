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

- `public.is_admin()` is used by authenticated admin RLS policies. It should not be executable by `anon`; retain the required `authenticated` and `service_role` access after reviewing all policy dependencies.
- `public.get_post_rating_summary(text)` intentionally returns only aggregate rating/count data to public readers. Keep its public execution only if this is still the desired product behavior; review its argument validation and output before changing its privileges.

No database changes were made while preparing this note.
