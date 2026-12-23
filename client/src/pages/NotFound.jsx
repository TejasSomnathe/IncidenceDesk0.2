import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function NotFound() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="notfound">
      <div className="notfound__card">
        <p className="notfound__code">404</p>
        <h1 className="notfound__title">Page not found</h1>
        <p className="notfound__text">
          The page you are looking for does not exist, or it may have been moved.
        </p>
        <div className="notfound__actions">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn--primary">
              Back to dashboard
            </Link>
          ) : (
            <Link to="/login" className="btn btn--primary">
              Go to sign in
            </Link>
          )}
          {isAuthenticated && (
            <Link to="/incidents" className="btn btn--secondary">
              View incidents
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
