import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="app-footer">
      <div>
        <strong>NaijaEats</strong>
        <p>Fresh Nigerian meals from local kitchens, delivered with simple tracking.</p>
      </div>

      <nav aria-label="Footer">
        <Link to="/explore">Restaurants</Link>
        <Link to="/orders">Orders</Link>
        <Link to="/addresses">Addresses</Link>
        <Link to="/account">Account</Link>
      </nav>

      <span>Support: hello@naijaeats.local</span>
    </footer>
  );
}
