import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { confirmLeave } from '../../lib/leaveGuard';
import { ADMIN_NAV, getActiveNavItem } from '../config/adminNav';

export default function AdminSidebar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('admin_sidebar_collapsed') === 'true';
  });

  const activeItem = getActiveNavItem(location.pathname, location.search);
  const [openGroups, setOpenGroups] = useState({});

  // Open a closed group when one of its screens is on display
  useEffect(() => {
    const group = ADMIN_NAV.find((section) => section.collapsible && section.items.some((item) => item.to === activeItem));
    if (group) setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
  }, [activeItem]);

  // Keep the current entry in view: the menu scrolls on short windows and on phones
  const navRef = useRef(null);
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeItem, openGroups]);

  const toggleGroup = (groupId) => setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));

  const toggleCollapse = () => {
    const nextState = !collapsed;
    setCollapsed(nextState);
    localStorage.setItem('admin_sidebar_collapsed', String(nextState));
  };

  const handleLogout = async () => {
    if (!confirmLeave()) return;
    await signOut();
    navigate('/admin/login');
  };

  const renderItem = (item) => {
    const active = item.to === activeItem;
    return (
      <Link
        key={item.to}
        to={item.to}
        className={`admin-nav-item ${active ? 'active' : ''}`}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
      >
        <i className={`bi ${item.icon}`} aria-hidden="true"></i>
        {!collapsed && <span>{item.label}</span>}
      </Link>
    );
  };

  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Admin Navigation Sidebar">
      <div className="admin-sidebar-header">
        <Link to="/admin" className="admin-brand" title="NAÏM BSILI CMS">
          <span className="brand-text">NAÏM BSILI</span> <span className="cms-badge">CMS</span>
        </Link>
        <button
          type="button"
          className="admin-sidebar-toggle-btn"
          onClick={toggleCollapse}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label="Toggle Sidebar"
        >
          <i className={`bi ${collapsed ? 'bi-chevron-right' : 'bi-chevron-left'}`}></i>
        </button>
      </div>

      <nav ref={navRef} className="admin-nav overflow-auto">
        {ADMIN_NAV.map((section) => {
          if (!section.collapsible) {
            return (
              <div key={section.id} className="nav-family-group" role="group" aria-label={section.title}>
                {section.title && !collapsed && <div className="nav-family-title" aria-hidden="true">{section.title}</div>}
                {section.items.map(renderItem)}
              </div>
            );
          }

          const isOpen = Boolean(openGroups[section.id]);
          const listId = `admin-nav-${section.id.toLowerCase()}`;
          return (
            <div key={section.id} className="nav-family-group">
              <button
                type="button"
                className={collapsed ? 'admin-nav-item nav-group-icon-btn' : 'nav-group-toggle-btn'}
                onClick={() => toggleGroup(section.id)}
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-label={collapsed ? section.title : undefined}
                title={collapsed ? section.title : undefined}
              >
                {collapsed ? <i className={`bi ${section.icon}`} aria-hidden="true"></i> : (
                  <>
                    <span>{section.title}</span>
                    <i className={`bi bi-chevron-down nav-chevron ${isOpen ? 'rotated' : ''}`} aria-hidden="true"></i>
                  </>
                )}
              </button>
              <div id={listId} className="nav-family-list" hidden={!isOpen}>{section.items.map(renderItem)}</div>
            </div>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        {!collapsed && (
          <div className="admin-user-info">
            <span className="admin-user-email" title={user?.email}>{user?.email || 'admin@naiimbsili.com'}</span>
            <span className="admin-user-role">{profile?.role || 'administrator'}</span>
          </div>
        )}
        <button className="admin-logout-btn" onClick={handleLogout} title="Sign Out" aria-label="Sign Out">
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </aside>
  );
}
