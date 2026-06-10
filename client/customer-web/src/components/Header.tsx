import { Link } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";
import { useCart } from "../context/CartContext";

export function Header() {
  const { itemCount } = useCart();

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="NaijaEats home">
        <img src={logo} alt="" />
        <span>NaijaEats</span>
      </Link>

      <nav className="primary-nav" aria-label="Primary navigation">
        <Link to="/">Home</Link>
        <Link to="/restaurants">Restaurants</Link>
        <Link to="/orders">Orders</Link>
        <Link to="/profile">Profile</Link>
      </nav>

      <div className="header-actions">
        <Link className="text-action" to="/login">
          Login
        </Link>
        <Link className="text-action" to="/signup">
          Sign up
        </Link>
        <Link className="cart-action" to="/cart">
          Cart
          {itemCount > 0 ? <span aria-label={`${itemCount} items in cart`}>{itemCount}</span> : null}
        </Link>
      </div>
    </header>
  );
}
