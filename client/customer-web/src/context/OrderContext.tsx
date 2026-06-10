import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import type { CustomerAddress } from "./AddressContext";
import type { CartItem } from "./CartContext";
import { getCustomerToken } from "../services/auth";
import { createCustomerOrder, fetchCustomerOrder, fetchCustomerOrders } from "../services/orders";

export type OrderStatus = "placed" | "confirmed" | "preparing" | "ready" | "on-the-way" | "delivered" | "cancelled";
export type DeliveryOption = "standard" | "priority";
export type PaymentOption = "card" | "transfer" | "cash";

export type CustomerOrder = {
  id: string;
  reference: string;
  placedAt: string;
  restaurant: {
    id: string;
    name: string;
    estimatedDeliveryTime: string;
  };
  items: CartItem[];
  address: CustomerAddress;
  deliveryNote: string;
  deliveryOption: DeliveryOption;
  paymentOption: PaymentOption;
  paymentStatus: string;
  subtotal: number;
  serviceFee: number;
  deliveryFee: number | null;
  status: OrderStatus;
};

export type CreateOrderInput = Omit<CustomerOrder, "id" | "reference" | "placedAt" | "paymentStatus" | "deliveryFee" | "status">;

type OrderContextValue = {
  orders: CustomerOrder[];
  loading: boolean;
  error: string;
  createOrder: (order: CreateOrderInput) => Promise<CustomerOrder>;
  findOrder: (orderId: string) => CustomerOrder | undefined;
  loadOrders: () => Promise<void>;
  loadOrder: (orderId: string) => Promise<CustomerOrder | undefined>;
};

const OrderContext = createContext<OrderContextValue | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (getCustomerToken()) {
      void loadOrders();
    }
  }, []);

  async function createOrder(input: CreateOrderInput) {
    const order = await createCustomerOrder(input);
    setOrders((currentOrders) => [order, ...currentOrders]);
    return order;
  }

  async function loadOrders() {
    if (!getCustomerToken()) {
      setOrders([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setOrders(await fetchCustomerOrders());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }

  async function loadOrder(orderId: string) {
    setLoading(true);
    setError("");

    try {
      const order = await fetchCustomerOrder(orderId);
      setOrders((currentOrders) => [order, ...currentOrders.filter((existingOrder) => existingOrder.id !== order.id)]);
      return order;
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load this order.");
      return undefined;
    } finally {
      setLoading(false);
    }
  }

  const value = useMemo<OrderContextValue>(
    () => ({
      orders,
      loading,
      error,
      createOrder,
      findOrder: (orderId: string) => orders.find((order) => order.id === orderId),
      loadOrders,
      loadOrder,
    }),
    [orders, loading, error],
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrders() {
  const orders = useContext(OrderContext);

  if (!orders) {
    throw new Error("useOrders must be used within OrderProvider.");
  }

  return orders;
}

export const orderStages: Array<{ status: OrderStatus; title: string; description: string }> = [
  {
    status: "placed",
    title: "Order placed",
    description: "Your order was sent to the restaurant.",
  },
  {
    status: "confirmed",
    title: "Restaurant confirmed",
    description: "The restaurant has accepted your order.",
  },
  {
    status: "preparing",
    title: "Preparing food",
    description: "Your meals are being prepared.",
  },
  {
    status: "ready",
    title: "Ready for pickup",
    description: "Your order is waiting for a rider.",
  },
  {
    status: "on-the-way",
    title: "On the way",
    description: "A rider is bringing your order.",
  },
  {
    status: "delivered",
    title: "Delivered",
    description: "Your order has arrived.",
  },
];
