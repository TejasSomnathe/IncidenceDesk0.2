import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isAdmin } from '../../utils/permissions';
import { DashboardIcon, TicketIcon, PlusIcon, ServerIcon, LogoutIcon, CloseIcon, ShieldIcon } from '../common/Icons';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
  { to: '/incidents', label: 'Incidents', icon: TicketIcon, end: true },
  { to: '/incidents/new', label: 'Create Incident', icon: PlusIcon },
  { to: '/services', label: 'Services', icon: ServerIcon, adminOnly: true },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleNavigate() {
    onClose?.();
  }

  return (
    <>
      <div
        className={`sidebar-overlay ${open ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="currentColor" opacity="0.16" />
              <path
                d="M12 6.5l7 12H5l7-12Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M12 10.5v3.5M12 16.2h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="sidebar__brand-name">IncidentDesk</p>
            <p className="sidebar__brand-tag">Pro · Engineering Ops</p>
          </div>
          <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label="Close navigation menu">
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__section-label">Workspace</p>
          <ul>
            {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin(user)).map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={handleNavigate}
                    className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <span className="avatar" aria-hidden="true">
              {(user?.name || '?').slice(0, 1).toUpperCase()}
            </span>
            <div className="sidebar__user-info">
              <p className="sidebar__user-name" title={user?.name}>
                {user?.name}
              </p>
              <p className="sidebar__user-email" title={user?.email}>
                {user?.email}
              </p>
            </div>
          </div>
          <p className={`role-chip role-chip--${user?.role}`}>
            <ShieldIcon />
            {isAdmin(user) ? 'Administrator' : 'Engineer'}
          </p>
          <button type="button" className="sidebar__logout" onClick={handleLogout}>
            <LogoutIcon />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
