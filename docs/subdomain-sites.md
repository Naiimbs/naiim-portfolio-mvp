# Subdomain static sites (ivioo, ssa)

Workflow: **Actions → Deploy subdomain static site → Run workflow** (pick `ivioo` or `ssa`, tick the confirmation).

| Site | Source repo (folder `site/`) | URL | Container | Note |
|---|---|---|---|---|
| ivioo | Naiimbs/i-vioo-website | https://ivioo.naiimbsili.com | ivioo-site (127.0.0.1:18190) | public |
| ssa | Naiimbs/ssamedicale-site | https://ssa.naiimbsili.com | ssa-preview (127.0.0.1:18191) | client preview, `X-Robots-Tag: noindex` |

One-time setup:
1. DNS: A records `ivioo` and `ssa` → VPS IP (done 19/12/2026).
2. Secret `SITES_READ_NEW_TOKEN` (older name `SITES_READ_TOKEN` also accepted) in the `production` environment: fine-grained GitHub token, repositories i-vioo-website + ssamedicale-site, permission Contents: Read-only.

What the workflow does: checks out the site repo, builds an `nginx:alpine` image on the VPS (`deploy/static-site/`), replaces only that site's container (rollback on failed health check), and on the first run appends one block to `/srv/proxy/caddy/Caddyfile` (backup, `caddy validate`, reload; restored if validation fails). Other services and their images are never touched.

Later moves: when i-vioo.com is bought, add it to Caddy and 301-redirect ivioo.naiimbsili.com. The S.S.A site goes to ssamedicale.tn (in the client's name) after their approval; the ssa preview container is then removed.
