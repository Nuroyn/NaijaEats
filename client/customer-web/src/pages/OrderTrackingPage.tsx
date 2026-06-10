import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { orderStages, type PaymentOption, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";
import { formatOrderDate, statusLabel } from "./OrdersPage";

export function OrderTrackingPage() {
  useDocumentTitle("Track order | NaijaEats");
  const { orderId = "" } = useParams();
  const { findOrder, loadOrder, loading, error } = useOrders();
  const order = findOrder(orderId);

  useEffect(() => {
    void loadOrder(orderId);
  }, [orderId]);

  if (loading && !order) {
    return (
      <main className="page-shell orders-page">
        <Header />
        <section className="cart-empty-page" aria-labelledby="loading-order-heading">
          <p>Order tracking</p>
          <h1 id="loading-order-heading">Loading order.</h1>
          <span>Fetching your current order status.</span>
        </section>
        <Footer />
      </main>
    );
  }

  if (!order) {
    return (
      <main className="page-shell orders-page">
        <Header />
        <section className="cart-empty-page" aria-labelledby="missing-order-heading">
          <p>Order tracking</p>
          <h1 id="missing-order-heading">Order not found.</h1>
          <span>{error || "This order may have been removed or the link may be incorrect."}</span>
          <Link className="profile-primary-action" to="/orders">
            Back to orders
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  const currentStageIndex = orderStages.findIndex((stage) => stage.status === order.status);

  return (
    <main className="page-shell orders-page">
      <Header />
      <section className="order-detail-heading" aria-labelledby="tracking-heading">
        <div>
          <p>{order.reference}</p>
          <h1 id="tracking-heading">{order.restaurant.name}</h1>
          <span>{formatOrderDate(order.placedAt)}</span>
        </div>
        <span className={`order-status order-status-${order.status}`}>{statusLabel(order.status)}</span>
      </section>

      <section className="order-detail-layout" aria-label="Order tracking details">
        <div className="order-detail-main">
          <section className="order-detail-card" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading">Track your order</h2>
            {order.status === "cancelled" ? (
              <div className="order-cancelled-message">
                <h3>Order cancelled</h3>
                <p>The restaurant could not fulfil this order. Any completed online payment should be refunded.</p>
              </div>
            ) : (
              <div className="order-timeline">
                {orderStages.map((stage, index) => {
                  const stageState = index < currentStageIndex ? "is-complete" : index === currentStageIndex ? "is-current" : "";

                  return (
                    <article className={stageState} key={stage.status}>
                      <span aria-hidden="true" />
                      <div>
                        <h3>{stage.title}</h3>
                        <p>{stage.description}</p>
                        {index === currentStageIndex ? <small>Current status</small> : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="order-detail-card" aria-labelledby="order-items-heading">
            <h2 id="order-items-heading">Items</h2>
            <div className="order-item-breakdown">
              {order.items.map((orderItem) => (
                <article key={orderItem.item.id}>
                  <div>
                    <h3>{orderItem.item.name}</h3>
                    <span>{orderItem.quantity} x {orderItem.item.price}</span>
                  </div>
                  <strong>{formatNaira(parseNaira(orderItem.item.price) * orderItem.quantity)}</strong>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="order-detail-sidebar">
          <section className="order-detail-card">
            <h2>Delivery details</h2>
            <dl className="order-detail-data">
              <div>
                <dt>Address</dt>
                <dd>{order.address.streetAddress}, {order.address.city}</dd>
              </div>
              <div>
                <dt>Delivery type</dt>
                <dd>{order.deliveryOption === "priority" ? "Priority delivery" : "Standard delivery"}</dd>
              </div>
              <div>
                <dt>Estimated time</dt>
                <dd>{order.restaurant.estimatedDeliveryTime}</dd>
              </div>
              {order.deliveryNote ? (
                <div>
                  <dt>Note</dt>
                  <dd>{order.deliveryNote}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="order-detail-card">
            <h2>Payment summary</h2>
            <dl className="order-payment-summary">
              <div>
                <dt>Payment</dt>
                <dd>{paymentLabel(order.paymentOption)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{order.paymentStatus}</dd>
              </div>
              <div>
                <dt>Subtotal</dt>
                <dd>{formatNaira(order.subtotal)}</dd>
              </div>
              <div>
                <dt>Service fee</dt>
                <dd>{formatNaira(order.serviceFee)}</dd>
              </div>
              <div>
                <dt>Delivery fee</dt>
                <dd>{order.deliveryFee === null ? "Pending rider route" : formatNaira(order.deliveryFee)}</dd>
              </div>
              <div className="order-payment-total">
                <dt>Current total</dt>
                <dd>{formatNaira(order.subtotal + order.serviceFee + (order.deliveryFee ?? 0))}</dd>
              </div>
            </dl>
          </section>

          <Link className="checkout-secondary-action order-back-action" to="/orders">
            Back to all orders
          </Link>
        </aside>
      </section>
      <Footer />
    </main>
  );
}

function paymentLabel(paymentOption: PaymentOption) {
  switch (paymentOption) {
    case "card":
      return "Card";
    case "transfer":
      return "Bank transfer";
    case "cash":
      return "Pay on delivery";
  }
}

function parseNaira(value: string) {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}
