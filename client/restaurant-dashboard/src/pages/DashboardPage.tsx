import { MenuAvailability } from "../components/MenuAvailability";
import { MetricCard } from "../components/MetricCard";
import { OrderQueue } from "../components/OrderQueue";
import type { MenuItem, OrderStatus, RestaurantOrder } from "../models/dashboard";
import type { RestaurantOverview } from "../services/auth";

type DashboardPageProps = {
  isAcceptingOrders: boolean;
  menuItems: MenuItem[];
  overview: RestaurantOverview | null;
  orders: RestaurantOrder[];
  isLoadingOrders: boolean;
  ordersError: string;
  orderUpdateError: string;
  onToggleItem: (itemId: string) => Promise<void> | void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
};

export function DashboardPage({
  isAcceptingOrders,
  menuItems,
  overview,
  orders,
  isLoadingOrders,
  ordersError,
  orderUpdateError,
  onToggleItem,
  onUpdateStatus,
}: DashboardPageProps) {
  const newOrders = orders.filter((order) => order.status === "new").length;

  function formatNaira(value: number) {
    return `₦${value.toLocaleString("en-NG", {
      maximumFractionDigits: 0,
    })}`;
  }

  return (
    <main className="dashboard-main">
      {!isAcceptingOrders ? (
        <section className="alert-banner" aria-live="polite">
          Orders are paused. Customers cannot place new orders until you resume.
        </section>
      ) : null}

      {newOrders ? (
        <section className="alert-banner new-order-alert" aria-live="polite">
          {newOrders} new order{newOrders > 1 ? "s" : ""} waiting for action.
        </section>
      ) : null}

      <section className="metrics-grid" aria-label="Restaurant performance">
        <MetricCard
          label="Today sales"
          value={formatNaira(overview?.todaySales ?? 0)}
          detail={`${overview?.todayOrders ?? 0} order${overview?.todayOrders === 1 ? "" : "s"} today`}
        />
        <MetricCard label="Active orders" value={`${overview?.activeOrders ?? 0}`} detail="Kitchen queue right now" />
        <MetricCard
          label="Average prep"
          value={overview?.averagePrepTime ?? "Not set"}
          detail="Based on menu prep times"
        />
        <MetricCard label="Rating" value={overview?.rating ?? "New"} detail={overview?.ratingDetail ?? "Loading"} />
      </section>

      <section className="dashboard-grid">
        <OrderQueue
          orders={orders}
          isLoading={isLoadingOrders}
          error={ordersError}
          updateError={orderUpdateError}
          onUpdateStatus={onUpdateStatus}
        />
        <MenuAvailability items={menuItems} onToggleItem={onToggleItem} />
      </section>
    </main>
  );
}
