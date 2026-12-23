import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isAdmin } from '../../utils/permissions';

/**
 * Admin-only route guard. Engineers are redirected to the dashboard.
 * The backend also rejects admin-only API calls from engineers with 403.
 */
export default function AdminRoute() {
  const { user } = useAuth();

  if (!isAdmin(user)) {
    return <Navigate to="/dashboard" replace state={{ accessDenied: true }} />;
  }

  return <Outlet />;
}
