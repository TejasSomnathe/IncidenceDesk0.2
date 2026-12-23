import { Link, useLocation } from 'react-router-dom';
import { MenuIcon } from '../common/Icons';

function pageMeta(pathname) {
  if (pathname === '/dashboard') return { title: 'Dashboard', crumb: 'Overview' };
  if (pathname === '/incidents') return { title: 'Incidents', crumb: 'All incidents' };
  if (pathname === '/incidents/new') return { title: 'Create Incident', crumb: 'New report' };
  if (/^\/incidents\/[^/]+$/.test(pathname)) return { title: 'Incident Details', crumb: 'Incident record' };
  if (pathname === '/services') return { title: 'Services', crumb: 'Service catalog' };
  return { title: 'IncidentDesk Pro', crumb: '' };
}

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const { title, crumb } = pageMeta(location.pathname);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button type="button" className="icon-btn topbar__menu" onClick={onMenuClick} aria-label="Open navigation menu">
          <MenuIcon />
        </button>
        <div>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/dashboard">IncidentDesk</Link>
            {crumb && (
              <>
                <span aria-hidden="true">/</span>
                <span>{crumb}</span>
              </>
            )}
          </nav>
          <h1 className="topbar__title">{title}</h1>
        </div>
      </div>
    </header>
  );
}
