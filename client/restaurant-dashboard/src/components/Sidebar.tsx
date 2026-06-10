import { NavLink } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/orders", label: "Orders" },
  { href: "/menu", label: "Menu" },
  { href: "/settings", label: "Settings" },
  { href: "/staff", label: "Staff" },
  { href: "/profile", label: "Profile" },
];

export function Sidebar() {
  return (
    <aside className="dashboard-sidebar">
      <NavLink className="dashboard-brand" to="/">
        <span aria-hidden="true">
          <img src={logo} alt="" />
        </span>
        <strong>NaijaEats</strong>
      </NavLink>

      <nav aria-label="Restaurant dashboard navigation">
        {navItems.map((item) => (
          <NavLink className={({ isActive }) => (isActive ? "is-active" : "")} end={item.href === "/"} key={item.href} to={item.href}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
