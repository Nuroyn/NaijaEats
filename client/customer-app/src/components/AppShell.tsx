import { NavLink, Outlet, useLocation } from "react-router-dom";

import { useCart } from "../context/CartContext";
import { Footer } from "./Footer";

export function AppShell() {
  const { itemCount } = useCart();
  const location = useLocation();
  const shouldShowFooter = location.pathname !== "/";

  return (
    <div className="app-shell">
      <Outlet />
      {shouldShowFooter ? <Footer /> : null}
      <nav className="bottom-nav" aria-label="Primary">
        <NavLink to="/" end>
          <span aria-hidden="true">⌂</span>
          Home
        </NavLink>
        <NavLink to="/explore">
          <span aria-hidden="true">⌕</span>
          Explore
        </NavLink>
        <NavLink to="/cart">
          <span aria-hidden="true">◴</span>
          Cart{itemCount ? <strong>{itemCount}</strong> : null}
        </NavLink>
        <NavLink to="/orders">
          <span aria-hidden="true">≡</span>
          Orders
        </NavLink>
        <NavLink to="/account">
          <span aria-hidden="true">○</span>
          Account
        </NavLink>
      </nav>
    </div>
  );
}
