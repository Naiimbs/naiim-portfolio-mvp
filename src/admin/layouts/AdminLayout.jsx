import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import AdminSidebar from '../components/AdminSidebar';
import AdminHeader from '../components/AdminHeader';
import '../styles/admin.css';

export default function AdminLayout() {
  const location = useLocation();

  const getPageTitle = (path) => {
    if (path === '/admin') return 'Tableau de bord';
    if (path.startsWith('/admin/registry')) return location.search.includes('from=case-studies') ? 'Études de cas' : 'Registre complet';
    if (path.startsWith('/admin/case-studies')) return 'Études de cas';
    if (path.startsWith('/admin/marketing/leads')) return 'Demandes';
    if (path.startsWith('/admin/marketing/downloads')) return 'Téléchargements';
    if (path.startsWith('/admin/marketing/supporters')) return 'Supporters & Donations';
    if (path.startsWith('/admin/marketing/campaigns')) return 'Marketing Campaigns';
    if (path.startsWith('/admin/marketing/feedback')) return 'Avis';
    if (path.startsWith('/admin/marketing')) return 'Marketing & Leads';
    if (path.startsWith('/admin/resources')) return 'Ressources';
    if (path.startsWith('/admin/agents')) return 'AI Agents';
    if (path.startsWith('/admin/mcp-connections')) return 'Connexions MCP';
    if (path.startsWith('/admin/runtime-console')) return 'Console';
    if (path.startsWith('/admin/content')) return 'Blog';
    if (path.startsWith('/admin/courses')) return 'Pages';
    if (path.startsWith('/admin/pages')) return 'Pages';
    if (path.startsWith('/admin/navigation')) return 'Menu du site';
    if (path.startsWith('/admin/settings/theme')) return 'Couleurs';
    if (path.startsWith('/admin/settings')) return 'Réglages';
    if (path.startsWith('/admin/media')) return 'Médias';
    if (path === '/admin/docs') return 'Documentation';
    if (path === '/admin/docs/deployment') return 'Deployment Guide';
    if (path === '/admin/docs/git') return 'Git Workflow';
    if (path === '/admin/docs/docker') return 'Docker Guide';
    if (path === '/admin/docs/vps') return 'VPS Guide';
    if (path === '/admin/docs/caddy') return 'Caddy & HTTPS';
    if (path === '/admin/docs/supabase') return 'Supabase & CMS';
    if (path === '/admin/docs/troubleshooting') return 'Troubleshooting';
    if (path === '/admin/docs/rollback') return 'Rollback Procedure';
    if (path === '/admin/docs/new-project') return 'New Project Deployment';
    if (path.startsWith('/admin/docs')) return 'Documentation';
    return 'Admin CMS';
  };

  const title = getPageTitle(location.pathname);
  const isPageEditor = location.pathname.startsWith('/admin/pages/') && location.pathname !== '/admin/pages';

  return (
    <div className="admin-layout">
      <Helmet>
        <title>{`${title} — Admin CMS`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminSidebar />
      <div className={`admin-main ${isPageEditor ? 'overflow-hidden' : ''}`}>
        <AdminHeader title={title} />
        <main className={`admin-content ${isPageEditor ? 'builder-mode' : ''}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
