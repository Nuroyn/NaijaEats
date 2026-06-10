import { Link, useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { clearCustomerAuth, getCustomerAuth } from "../services/auth";

export function AccountPage() {
  useDocumentTitle("Account | NaijaEats");
  const navigate = useNavigate();
  const auth = getCustomerAuth();
  const displayName = auth?.fullName ?? "NaijaEats Customer";

  function handleSignOut() {
    clearCustomerAuth();
    navigate("/", { replace: true });
  }

  return (
    <main className="screen account-screen">
      <section className="account-hero">
        <div className="avatar">{displayName.charAt(0).toUpperCase()}</div>
        <div>
          <p>Customer account</p>
          <h1>{displayName}</h1>
          <span>{auth?.email ?? "Manage orders, addresses, and cart activity."}</span>
        </div>
      </section>

      <section className="settings-list" aria-label="Account actions">
        <Link to="/orders">Orders</Link>
        <Link to="/addresses">Addresses</Link>
        <Link to="/explore">Browse restaurants</Link>
        <Link to="/cart">View cart</Link>
        <button onClick={handleSignOut} type="button">Sign out</button>
      </section>
    </main>
  );
}
