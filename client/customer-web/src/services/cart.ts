import type { CartState } from "../context/CartContext";
import { apiRequest } from "./api";
import { getCustomerToken } from "./auth";

type CartResponse = {
  cart: CartState;
};

export async function fetchCustomerCart() {
  const response = await customerCartRequest<CartResponse>("/customer-cart");
  return response.cart;
}

export async function saveCustomerCart(cart: CartState) {
  const response = await customerCartRequest<CartResponse>("/customer-cart", {
    method: "PUT",
    body: JSON.stringify({
      restaurantId: cart.restaurant?.id ?? null,
      items: cart.items.map((cartItem) => ({
        itemId: cartItem.item.id,
        quantity: cartItem.quantity,
      })),
    }),
  });

  return response.cart;
}

export async function clearCustomerCart() {
  const response = await customerCartRequest<CartResponse>("/customer-cart", {
    method: "DELETE",
  });

  return response.cart;
}

async function customerCartRequest<T>(path: string, options: RequestInit = {}) {
  const token = getCustomerToken();

  if (!token) {
    throw new Error("Sign in before syncing your cart.");
  }

  return apiRequest<T>(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}
