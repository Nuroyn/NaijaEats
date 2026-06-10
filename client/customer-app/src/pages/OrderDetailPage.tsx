import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";

import { orderStages, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";
import { statusLabel } from "./OrdersPage";

export function OrderDetailPage() {
  useDocumentTitle("Track order | NaijaEats");
  const { orderId = "" } = useParams();
  const { findOrder, loadOrder, loading, error } = useOrders();
  const order = findOrder(orderId);

  useEffect(() => {
    void loadOrder(orderId);
  }, [orderId]);

  if (loading && !order) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <h1>Loading order</h1>
          <p>Fetching the latest tracking status.</p>
        </section>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <h1>Order not found</h1>
          <p>{error || "This order may have been removed."}</p>
          <Link className="primary-action" to="/orders">Back to orders</Link>
        </section>
      </main>
    );
  }

  const currentStageIndex = orderStages.findIndex((stage) => stage.status === order.status);

  return (
    <main className="screen">
      <section className="screen-header compact">
        <p>{order.reference}</p>
        <h1>{order.restaurant.name}</h1>
        <span>{statusLabel(order.status)}</span>
      </section>

      <section className="checkout-card">
        <h2>Tracking</h2>
        <div className="timeline">
          {orderStages.map((stage, index) => (
            <article className={index <= currentStageIndex ? "is-active" : ""} key={stage.status}>
              <span />
              <strong>{stage.title}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="checkout-card">
        <h2>Items</h2>
        {order.items.map((item) => (
          <div className="summary-line" key={item.item.id}>
            <span>{item.quantity} x {item.item.name}</span>
            <strong>{item.item.price}</strong>
          </div>
        ))}
      </section>

      <section className="checkout-card">
        <h2>Delivery</h2>
        <p>{order.address.streetAddress}, {order.address.city}</p>
        {order.deliveryNote ? <span>{order.deliveryNote}</span> : null}
      </section>

      <section className="checkout-card">
        <h2>Payment</h2>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatNaira(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Service fee</dt>
            <dd>{formatNaira(order.serviceFee)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{order.deliveryFee === null ? "Pending" : formatNaira(order.deliveryFee)}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
