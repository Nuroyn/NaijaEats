import { OrderQueue } from "../components/OrderQueue";
import type { OrderStatus, RestaurantOrder } from "../models/dashboard";

type OrdersPageProps = {
  orders: RestaurantOrder[];
  isLoadingOrders: boolean;
  ordersError: string;
  orderUpdateError: string;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
};

export function OrdersPage({
  orders,
  isLoadingOrders,
  ordersError,
  orderUpdateError,
  onUpdateStatus,
}: OrdersPageProps) {
  return (
    <main className="dashboard-main">
      <div className="page-heading">
        <p>Operations</p>
        <h1>Manage restaurant orders</h1>
      </div>
      <OrderQueue
        orders={orders}
        isLoading={isLoadingOrders}
        error={ordersError}
        updateError={orderUpdateError}
        onUpdateStatus={onUpdateStatus}
      />
    </main>
  );
}
