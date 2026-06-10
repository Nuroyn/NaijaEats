import { useEffect } from "react";
import { Link } from "react-router-dom";

import { type CustomerOrder, type OrderStatus, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

export function OrdersPage() {
  useDocumentTitle("Orders | NaijaEats");
  const { orders, loading, error, loadOrders } = useOrders();

  useEffect(() => {
    void loadOrders();
  }, []);

  return (
    <main className="screen">
      <section className="screen-header compact">
        <p>Your orders</p>
        <h1>Orders and tracking</h1>
      </section>

      {loading && !orders.length ? (
        <section className="empty-panel">
          <h2>Loading orders</h2>
          <p>Fetching your latest orders.</p>
        </section>
      ) : error ? (
        <section className="empty-panel">
          <h2>Unable to load orders</h2>
          <p>{error}</p>
        </section>
      ) : orders.length ? (
        <section className="order-list">
          {orders.map((order) => (
            <Link className="order-card" key={order.id} to={`/orders/${order.id}`}>
              <div>
                <h2>{order.restaurant.name}</h2>
                <p>{itemSummary(order)}</p>
                <span>{order.reference}</span>
              </div>
              <div>
                <strong>{formatNaira(order.subtotal + order.serviceFee)}</strong>
                <span>{statusLabel(order.status)}</span>
              </div>
            </Link>
          ))}
        </section>
      ) : (
        <section className="empty-panel">
          <h2>No orders yet</h2>
          <p>Your placed orders will show up here.</p>
          <Link className="primary-action" to="/explore">Browse restaurants</Link>
        </section>
      )}
    </main>
  );
}

export function statusLabel(status: OrderStatus) {
  switch (status) {
    case "placed":
      return "Placed";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Preparing";
    case "ready":
      return "Ready";
    case "on-the-way":
      return "On the way";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
  }
}

function itemSummary(order: CustomerOrder) {
  return order.items.map((item) => `${item.quantity} x ${item.item.name}`).join(", ");
}
