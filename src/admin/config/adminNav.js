/**
 * Admin menu. One entry per job; screens without data, duplicate screens and
 * per-type shortcuts stay reachable by URL but are not listed here.
 *
 * `match` lists every path that belongs to an entry, including unlisted screens,
 * so the menu always shows where the user is. The longest match wins.
 */
export const ADMIN_NAV = [
  {
    id: 'HOME',
    items: [{ to: '/admin', label: 'Tableau de bord', icon: 'bi-speedometer2' }],
  },
  {
    id: 'CONTENT',
    title: 'Contenu',
    items: [
      { to: '/admin/case-studies', label: 'Études de cas', icon: 'bi-journal-richtext', match: ['/admin/case-studies', '/admin/projects'] },
      { to: '/admin/content', label: 'Blog', icon: 'bi-journal-text' },
      { to: '/admin/pages', label: 'Pages', icon: 'bi-file-earmark-richtext', match: ['/admin/pages', '/admin/courses'] },
      { to: '/admin/resources', label: 'Ressources', icon: 'bi-collection' },
      { to: '/admin/media', label: 'Médias', icon: 'bi-images' },
    ],
  },
  {
    id: 'CLIENTS',
    title: 'Clients',
    items: [
      { to: '/admin/marketing/leads', label: 'Demandes', icon: 'bi-people-fill', match: ['/admin/marketing'] },
      { to: '/admin/marketing/downloads', label: 'Téléchargements', icon: 'bi-download' },
      { to: '/admin/marketing/feedback', label: 'Avis', icon: 'bi-star-half' },
    ],
  },
  {
    id: 'SITE',
    title: 'Site',
    items: [
      { to: '/admin/navigation', label: 'Menu du site', icon: 'bi-compass' },
      { to: '/admin/settings', label: 'Réglages', icon: 'bi-gear' },
      { to: '/admin/settings/theme', label: 'Couleurs', icon: 'bi-palette' },
    ],
  },
  {
    id: 'ADVANCED',
    title: 'Avancé',
    icon: 'bi-sliders',
    collapsible: true,
    items: [
      { to: '/admin/registry', label: 'Registre complet', icon: 'bi-grid-3x3-gap' },
      { to: '/admin/mcp-connections', label: 'Connexions MCP', icon: 'bi-hdd-network' },
      { to: '/admin/runtime-console', label: 'Console', icon: 'bi-terminal', match: ['/admin/runtime-console', '/admin/agents'] },
      { to: '/admin/docs', label: 'Documentation', icon: 'bi-book' },
    ],
  },
];

/** Marks a registry entry opened from another list, so the menu and Back stay on that list. */
export const FROM_CASE_STUDIES = '?from=case-studies';

const isInside = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/** The menu entry (its `to`) that owns a location, or null. */
export function getActiveNavItem(pathname, search = '') {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') return '/admin';
  if (isInside(path, '/admin/registry') && new URLSearchParams(search).get('from') === 'case-studies') {
    return '/admin/case-studies';
  }

  let best = null;
  for (const item of ADMIN_NAV.flatMap((section) => section.items)) {
    if (item.to === '/admin') continue;
    for (const prefix of item.match || [item.to]) {
      if (isInside(path, prefix) && prefix.length > (best?.length ?? 0)) {
        best = { to: item.to, length: prefix.length };
      }
    }
  }
  return best?.to ?? null;
}
