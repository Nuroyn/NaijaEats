import { Link } from "react-router-dom";

import type { OrderStatus, RestaurantOrder } from "../models/dashboard";

type OrderQueueProps = {
  orders: RestaurantOrder[];
  isLoading: boolean;
  error: string;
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

export function OrderQueue({ orders, isLoading, error, updateError, onUpdateStatus }: OrderQueueProps) {
  return (
    <section className="dashboard-panel" aria-labelledby="orders-heading">
      <div className="panel-heading">
        <div>
          <p>Live queue</p>
          <h2 id="orders-heading">Orders</h2>
        </div>
        <span>{orders.filter((order) => order.status !== "rejected").length} active</span>
      </div>

      {updateError ? (
        <div className="order-state-message order-state-error" role="alert">
          <strong>Failed to update order</strong>
          <p>{updateError}</p>
        </div>
      ) : null}

      {error ? (
        <div className="order-state-message order-state-error" role="alert">
          <strong>API error</strong>
          <p>{error}</p>
        </div>
      ) : null}

      <div className="order-list">
        {isLoading ? (
          <article className="order-card order-state-card" aria-busy="true">
            <div>
              <span className="status-pill status-accepted">Loading orders</span>
              <h3>Checking the kitchen queue</h3>
              <p>Orders from the backend will appear here shortly.</p>
            </div>
          </article>
        ) : orders.length ? (
          orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-main">
                <div>
                  <span className={`status-pill status-${order.status}`}>{statusLabels[order.status]}</span>
                  <h3>{order.customerName}</h3>
                  <p>{order.items.join(", ")}</p>
                </div>
                <strong>{order.total}</strong>
              </div>

              <div className="order-meta">
                <span>{order.id}</span>
                <span>{order.placedAt}</span>
              </div>

              <div className="order-actions">
                <Link className="order-link-button" to={`/orders/${order.id}`}>
                  View details
                </Link>

                {order.status === "new" ? (
                  <>
                    <button type="button" onClick={() => void onUpdateStatus(order.id, "accepted")}>
                      Accept
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      onClick={() => void onUpdateStatus(order.id, "rejected")}
                    >
                      Reject
                    </button>
                  </>
                ) : null}

                {order.status === "accepted" ? (
                  <button type="button" onClick={() => void onUpdateStatus(order.id, "preparing")}>
                    Start preparing
                  </button>
                ) : null}

                {order.status === "preparing" ? (
                  <button type="button" onClick={() => void onUpdateStatus(order.id, "ready")}>
                    Mark ready
                  </button>
                ) : null}
              </div>
            </article>
          ))
        ) : (
          <article className="order-card order-state-card">
            <div className="order-main">
              <div>
                <span className="status-pill status-ready">No orders yet</span>
                <h3>No active customer orders</h3>
                <p>When a customer places an order, it will appear here with accept and reject actions.</p>
              </div>
              <strong>₦0</strong>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
