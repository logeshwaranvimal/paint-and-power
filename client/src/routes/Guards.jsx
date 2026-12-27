import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

function RouteLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

export function ProtectedRoute() {
  const { isAuthenticated, initialized } = useSelector((s) => s.auth);
  const location = useLocation();

  if (!initialized) return <RouteLoading />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  return <Outlet />;
}

export function AdminRoute() {
  const { user, isAuthenticated, initialized } = useSelector((s) => s.auth);
  const location = useLocation();

  if (!initialized) return <RouteLoading />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (user?.role !== 'admin') {
    return <Navigate to="/unauthorized" replace />;
  }
  return <Outlet />;
}
