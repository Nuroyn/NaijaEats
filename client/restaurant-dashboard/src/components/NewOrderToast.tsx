import { Link } from "react-router-dom";

import type { RestaurantOrder } from "../models/dashboard";

type NewOrderToastProps = {
  order: RestaurantOrder | null;
  onDismiss: () => void;
};

export function NewOrderToast({ order, onDismiss }: NewOrderToastProps) {
  if (!order) {
    return null;
  }

  return (
    <aside className="new-order-toast" aria-live="assertive">
      <div>
        <p>New order</p>
        <h2>{order.customerName}</h2>
        <span>
          {order.total} · {order.items.join(", ")}
        </span>
      </div>
      <div>
        <Link to={`/orders/${order.id}`}>View</Link>
        <button type="button" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </aside>
  );
}
