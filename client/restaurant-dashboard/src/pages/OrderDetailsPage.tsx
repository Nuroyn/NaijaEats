import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { OrderStatus } from "../models/dashboard";
import { fetchRestaurantOrderDetail, type RestaurantOrderDetail } from "../services/auth";

type OrderDetailsPageProps = {
  orderId: string;
  updateError: string;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
};

const statusLabels: Record<OrderStatus, string> = {
  new: "New",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  rejected: "Rejected",
};

export function OrderDetailsPage({ orderId, updateError, onUpdateStatus }: OrderDetailsPageProps) {
  const [order, setOrder] = useState<RestaurantOrderDetail | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    setError("");

    fetchRestaurantOrderDetail(orderId)
      .then((response) => {
        if (isMounted) {
          setOrder(response.order);
        }
      })
      .catch((fetchError) => {
        if (isMounted) {
          setError(fetchError instanceof Error ? fetchError.message : "Unable to load order.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  async function handleUpdateStatus(status: OrderStatus) {
    if (!order) {
      return;
    }

    await onUpdateStatus(order.id, status);
    const response = await fetchRestaurantOrderDetail(order.id);
    setOrder(response.order);
  }

  if (isLoading) {
    return (
      <main className="dashboard-main">
        <p className="meal-form-message">Loading order details...</p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="dashboard-main">
        <div className="page-heading">
          <p>Orders</p>
          <h1>Order not available</h1>
        </div>
        <p className="auth-message auth-error">{error || "Order not found."}</p>
        <Link className="order-link-button" to="/orders">
          Back to orders
        </Link>
      </main>
    );
  }

  return (
    <main className="dashboard-main order-details-page">
      <div className="page-heading order-detail-heading">
        <div>
          <p>Order details</p>
          <h1>{order.customerName}</h1>
        </div>
        <div className="order-detail-heading-actions">
          <Link className="order-link-button" to="/orders">
            Back to orders
          </Link>
          <button type="button" onClick={() => window.print()}>
            Print receipt
          </button>
        </div>
      </div>

      {updateError ? (
        <div className="order-state-message order-state-error" role="alert">
          <strong>Failed to update order</strong>
          <p>{updateError}</p>
        </div>
      ) : null}

      <section className="dashboard-panel order-receipt" aria-label="Printable receipt">
        <div className="panel-heading">
          <div>
            <p>Receipt</p>
            <h2>NaijaEats order</h2>
          </div>
          <span>{order.id}</span>
        </div>

        <div className="order-detail-summary">
          <div>
            <span className={`status-pill status-${order.status}`}>{statusLabels[order.status]}</span>
            <h3>{order.customerName}</h3>
            <p>{order.customerPhone}</p>
          </div>
          <strong>{order.total}</strong>
        </div>

        <div className="order-detail-grid">
          <section>
            <h3>Delivery</h3>
            <dl>
              <div>
                <dt>Address</dt>
                <dd>{order.deliveryAddress}</dd>
              </div>
              <div>
                <dt>Notes</dt>
                <dd>{order.deliveryNotes}</dd>
              </div>
              <div>
                <dt>Rider status</dt>
                <dd>{order.riderStatus}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3>Payment</h3>
            <dl>
              <div>
                <dt>Status</dt>
                <dd>{order.paymentStatus}</dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>{order.paymentReference}</dd>
              </div>
              <div>
                <dt>Placed</dt>
                <dd>{order.placedAt}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="order-item-breakdown" aria-labelledby="order-items-heading">
          <h3 id="order-items-heading">Items</h3>
          <div>
            {order.items.map((item) => (
              <article key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.quantity} x {item.unitPrice}
                  </span>
                </div>
                <strong>{item.lineTotal}</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="order-timeline" aria-labelledby="order-timeline-heading">
          <h3 id="order-timeline-heading">Timeline</h3>
          <div>
            {order.timeline.map((item) => (
              <article className={item.status} key={item.label}>
                <span aria-hidden="true" />
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.time ?? "Waiting"}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="dashboard-panel order-detail-actions" aria-label="Order actions">
        <div>
          <h2>Update order</h2>
          <p>Move this order through the kitchen workflow.</p>
        </div>
        <div className="order-actions">
          {order.status === "new" ? (
            <>
              <button type="button" onClick={() => void handleUpdateStatus("accepted")}>
                Accept
              </button>
              <button className="danger-action" type="button" onClick={() => void handleUpdateStatus("rejected")}>
                Reject
              </button>
            </>
          ) : null}

          {order.status === "accepted" ? (
            <button type="button" onClick={() => void handleUpdateStatus("preparing")}>
              Start preparing
            </button>
          ) : null}

          {order.status === "preparing" ? (
            <button type="button" onClick={() => void handleUpdateStatus("ready")}>
              Mark ready
            </button>
          ) : null}
        </div>
      </section>
    </main>
  );
}
