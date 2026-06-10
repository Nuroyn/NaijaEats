import { Link } from "react-router-dom";

import { useCart } from "../context/CartContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

export function CartPage() {
  useDocumentTitle("Cart | NaijaEats");
  const { restaurant, items, itemCount, subtotal, incrementItem, decrementItem, removeItem, clearCart } = useCart();

  if (!restaurant || !items.length) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <p>Cart</p>
          <h1>Your cart is empty.</h1>
          <span>Add meals from a restaurant to start an order.</span>
          <Link className="primary-action" to="/explore">Browse restaurants</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="screen cart-screen">
      <section className="screen-header compact">
        <p>Cart</p>
        <h1>{restaurant.name}</h1>
        <span>{itemCount} items</span>
      </section>

      <section className="cart-lines">
        {items.map((cartItem) => (
          <article className="cart-line" key={cartItem.item.id}>
            <div>
              <h2>{cartItem.item.name}</h2>
              <span>{cartItem.item.price}</span>
            </div>
            <div className="quantity-stepper">
              <button onClick={() => decrementItem(cartItem.item.id)} type="button">-</button>
              <strong>{cartItem.quantity}</strong>
              <button onClick={() => incrementItem(cartItem.item.id)} type="button">+</button>
            </div>
            <button className="text-button" onClick={() => removeItem(cartItem.item.id)} type="button">Remove</button>
          </article>
        ))}
      </section>

      <section className="checkout-card">
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatNaira(subtotal)}</dd>
          </div>
          <div>
            <dt>Minimum</dt>
            <dd>{restaurant.minimumOrder}</dd>
          </div>
          <div>
            <dt>ETA</dt>
            <dd>{restaurant.estimatedDeliveryTime}</dd>
          </div>
        </dl>
        <Link className="primary-action" to="/checkout">Continue</Link>
        <button className="secondary-action" onClick={clearCart} type="button">Clear cart</button>
      </section>
    </main>
  );
}
