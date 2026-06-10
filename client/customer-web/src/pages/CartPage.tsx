import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useCart } from "../context/CartContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

export function CartPage() {
  useDocumentTitle("Cart | NaijaEats");
  const { restaurant, items, itemCount, subtotal, incrementItem, decrementItem, removeItem, clearCart } = useCart();

  if (!restaurant || !items.length) {
    return (
      <main className="page-shell cart-page">
        <Header />
        <section className="cart-empty-page" aria-labelledby="cart-heading">
          <p>Cart</p>
          <h1 id="cart-heading">Your cart is empty.</h1>
          <span>Choose a restaurant and add a meal to begin your order.</span>
          <Link className="profile-primary-action" to="/restaurants">
            Browse restaurants
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="page-shell cart-page">
      <Header />
      <section className="cart-page-heading" aria-labelledby="cart-heading">
        <div>
          <p>Cart</p>
          <h1 id="cart-heading">{restaurant.name}</h1>
          <span>{itemCount} items in your order</span>
        </div>
        <button className="cart-clear-action" type="button" onClick={clearCart}>
          Clear cart
        </button>
      </section>

      <section className="cart-page-layout" aria-label="Cart review">
        <div className="cart-item-list">
          {items.map((cartItem) => (
            <article className="cart-line-item" key={cartItem.item.id}>
              <div>
                <h2>{cartItem.item.name}</h2>
                <p>{cartItem.item.description}</p>
                <strong>{cartItem.item.price}</strong>
              </div>
              <div className="cart-line-actions">
                <div className="quantity-control" aria-label={`Quantity for ${cartItem.item.name}`}>
                  <button type="button" onClick={() => decrementItem(cartItem.item.id)} aria-label="Decrease quantity">
                    -
                  </button>
                  <strong>{cartItem.quantity}</strong>
                  <button type="button" onClick={() => incrementItem(cartItem.item.id)} aria-label="Increase quantity">
                    +
                  </button>
                </div>
                <button className="cart-remove-action" type="button" onClick={() => removeItem(cartItem.item.id)}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>

        <aside className="cart-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatNaira(subtotal)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>Calculated at checkout</dd>
            </div>
            <div>
              <dt>ETA</dt>
              <dd>{restaurant.estimatedDeliveryTime}</dd>
            </div>
          </dl>
          <p>Minimum order: {restaurant.minimumOrder}</p>
          <Link className="checkout-action" to="/checkout">
            Continue to checkout
          </Link>
          <Link className="cart-continue-action" to={`/restaurants/${restaurant.id}`}>
            Add more items
          </Link>
        </aside>
      </section>
      <Footer />
    </main>
  );
}
