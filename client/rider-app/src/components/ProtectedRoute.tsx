import { Navigate, Outlet, useLocation } from "react-router-dom";

import { isRiderAuthenticated } from "../services/auth";

export function ProtectedRoute() {
  const location = useLocation();

  if (!isRiderAuthenticated()) {
    return <Navigate replace state={{ from: location.pathname }} to="/login" />;
  }

  return <Outlet />;
}
