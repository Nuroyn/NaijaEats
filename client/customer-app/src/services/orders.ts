import type { CreateOrderInput, CustomerOrder } from "../context/OrderContext";
import { apiRequest } from "./api";
import { getCustomerToken } from "./auth";

type OrderResponse = {
  order: CustomerOrder;
};

type OrdersResponse = {
  orders: CustomerOrder[];
};

export async function createCustomerOrder(payload: CreateOrderInput) {
  const response = await customerOrderRequest<OrderResponse>("/customer-orders", {
    method: "POST",
    body: JSON.stringify({
      restaurantId: payload.restaurant.id,
      items: payload.items.map((item) => ({
        itemId: item.item.id,
        quantity: item.quantity,
      })),
      addressId: payload.address.id,
      deliveryNote: payload.deliveryNote,
      deliveryOption: payload.deliveryOption,
      paymentOption: payload.paymentOption,
    }),
  });

  return response.order;
}

export async function fetchCustomerOrders() {
  const response = await customerOrderRequest<OrdersResponse>("/customer-orders");
  return response.orders;
}

export async function fetchCustomerOrder(orderId: string) {
  const response = await customerOrderRequest<OrderResponse>(`/customer-orders/${orderId}`);
  return response.order;
}

async function customerOrderRequest<T>(path: string, options: RequestInit = {}) {
  const token = getCustomerToken();

  if (!token) {
    throw new Error("Sign in before accessing orders.");
  }

  return apiRequest<T>(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}
