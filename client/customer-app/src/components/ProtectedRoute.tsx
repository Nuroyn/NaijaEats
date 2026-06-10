import { Navigate, Outlet, useLocation } from "react-router-dom";

import { isCustomerAuthenticated } from "../services/auth";

export function ProtectedRoute() {
  const location = useLocation();

  if (!isCustomerAuthenticated()) {
    return <Navigate replace state={{ from: location.pathname }} to="/login" />;
  }

  return <Outlet />;
}
