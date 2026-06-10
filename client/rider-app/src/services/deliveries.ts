import type { DeliveryOffer, DeliveryStatus } from "../models/delivery";
import { apiRequest } from "./api";
import { getRiderToken } from "./auth";

type DeliveriesResponse = {
  deliveries: DeliveryOffer[];
};

type DeliveryResponse = {
  delivery: DeliveryOffer;
};

export async function fetchDeliveries() {
  const response = await riderRequest<DeliveriesResponse>("/rider-deliveries");
  return response.deliveries;
}

export async function fetchDelivery(deliveryId: string) {
  try {
    const response = await riderRequest<DeliveryResponse>(`/rider-deliveries/${deliveryId}`);
    return response.delivery;
  } catch {
    return null;
  }
}

export async function updateDeliveryStatus(deliveryId: string, status: DeliveryStatus) {
  const response = await riderRequest<DeliveryResponse>(`/rider-deliveries/${deliveryId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

  return response.delivery;
}

async function riderRequest<T>(path: string, options: RequestInit = {}) {
  const token = getRiderToken();

  if (!token) {
    throw new Error("Sign in before accessing rider deliveries.");
  }

  return apiRequest<T>(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}
