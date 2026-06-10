import { NavLink, Outlet, useLocation } from "react-router-dom";

const authRoutes = new Set(["/login", "/signup"]);

export function AppShell() {
  const location = useLocation();
  const shouldShowNav = !authRoutes.has(location.pathname);

  return (
    <div className="app-shell">
      <Outlet />
      {shouldShowNav ? (
        <nav className="bottom-nav" aria-label="Primary">
          <NavLink to="/" end>
            <span aria-hidden="true">⌂</span>
            Home
          </NavLink>
          <NavLink to="/deliveries">
            <span aria-hidden="true">≡</span>
            Jobs
          </NavLink>
          <NavLink to="/earnings">
            <span aria-hidden="true">₦</span>
            Earnings
          </NavLink>
          <NavLink to="/profile">
            <span aria-hidden="true">○</span>
            Profile
          </NavLink>
        </nav>
      ) : null}
    </div>
  );
}
