/** Shared split-screen layout for the Login and Register pages. */
export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="auth-brand__logo">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" opacity="0.18" />
            <path d="M12 6.5l7 12H5l7-12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 10.5v3.5M12 16.2h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span>IncidentDesk Pro</span>
        </div>
        <div className="auth-brand__body">
          <h2>Incident management and SLA tracking for engineering teams.</h2>
          <p>
            Report production failures, assign owners, monitor resolution deadlines and keep a complete
            history of every incident in one workspace.
          </p>
          <ul className="auth-brand__points">
            <li>Severity-based SLA deadlines: 4h, 24h and 72h</li>
            <li>Controlled incident lifecycle with full audit timeline</li>
            <li>Live dashboard for workload and resolution performance</li>
          </ul>
        </div>
        <p className="auth-brand__foot">Internal engineering operations platform</p>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  );
}
