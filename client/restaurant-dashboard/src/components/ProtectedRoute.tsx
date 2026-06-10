import { Navigate, Outlet, useLocation } from "react-router-dom";

import { isRestaurantAuthenticated } from "../services/auth";

export function ProtectedRoute() {
  const location = useLocation();

  if (!isRestaurantAuthenticated()) {
    return <Navigate replace to={`/login?redirect=${encodeURIComponent(location.pathname)}`} />;
  }

  return <Outlet />;
}
