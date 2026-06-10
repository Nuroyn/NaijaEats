import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { type CustomerOrder, type OrderStatus, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

type OrderFilter = "all" | "active" | "completed";

export function OrdersPage() {
  useDocumentTitle("Orders | NaijaEats");
  const { orders, loading, error, loadOrders } = useOrders();
  const [filter, setFilter] = useState<OrderFilter>("all");

  useEffect(() => {
    void loadOrders();
  }, []);

  const filteredOrders = orders.filter((order) => {
    if (filter === "active") {
      return order.status !== "delivered" && order.status !== "cancelled";
    }

    if (filter === "completed") {
      return order.status === "delivered" || order.status === "cancelled";
    }

    return true;
  });

  return (
    <main className="page-shell orders-page">
      <Header />
      <section className="orders-heading" aria-labelledby="orders-heading">
        <div>
          <p>Your orders</p>
          <h1 id="orders-heading">Orders and tracking</h1>
          <span>Track active deliveries and revisit past meals.</span>
        </div>
        <Link className="profile-primary-action" to="/restaurants">
          Start new order
        </Link>
      </section>

      <section className="orders-layout" aria-label="Your order history">
        <div className="orders-filter" aria-label="Filter orders">
          {(["all", "active", "completed"] as OrderFilter[]).map((option) => (
            <button
              className={filter === option ? "is-selected" : ""}
              key={option}
              onClick={() => setFilter(option)}
              type="button"
            >
              {filterLabel(option)}
            </button>
          ))}
        </div>

        {loading && !orders.length ? (
          <div className="orders-empty">
            <h2>Loading orders</h2>
            <p>Fetching your latest order history.</p>
          </div>
        ) : error ? (
          <div className="orders-empty">
            <h2>Unable to load orders</h2>
            <p>{error}</p>
            <button type="button" onClick={() => void loadOrders()}>Try again</button>
          </div>
        ) : filteredOrders.length ? (
          <div className="orders-list">
            {filteredOrders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-card-main">
                  <div className="order-card-title">
                    <h2>{order.restaurant.name}</h2>
                    <span className={`order-status order-status-${order.status}`}>{statusLabel(order.status)}</span>
                  </div>
                  <p>{itemSummary(order)}</p>
                  <small>
                    {order.reference} - {formatOrderDate(order.placedAt)}
                  </small>
                </div>
                <div className="order-card-side">
                  <strong>{formatNaira(order.subtotal + order.serviceFee)}</strong>
                  <Link to={`/orders/${order.id}`}>
                    {order.status === "delivered" || order.status === "cancelled" ? "View details" : "Track order"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="orders-empty">
            <h2>{orders.length ? "No orders in this filter" : "No orders yet"}</h2>
            <p>{orders.length ? "Select another filter to see your orders." : "Your placed orders will appear here for tracking."}</p>
            {!orders.length ? (
              <Link className="profile-primary-action" to="/restaurants">
                Browse restaurants
              </Link>
            ) : null}
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}

export function statusLabel(status: OrderStatus) {
  switch (status) {
    case "placed":
      return "Order placed";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Preparing";
    case "ready":
      return "Ready for pickup";
    case "on-the-way":
      return "On the way";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
  }
}

export function formatOrderDate(placedAt: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(placedAt));
}

function itemSummary(order: CustomerOrder) {
  return order.items.map((item) => `${item.quantity} x ${item.item.name}`).join(", ");
}

function filterLabel(filter: OrderFilter) {
  switch (filter) {
    case "all":
      return "All orders";
    case "active":
      return "Active";
    case "completed":
      return "Completed";
  }
}
