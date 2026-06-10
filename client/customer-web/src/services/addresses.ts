import type { AddressInput, CustomerAddress } from "../context/AddressContext";
import { apiRequest } from "./api";
import { getCustomerToken } from "./auth";

type AddressResponse = {
  address: CustomerAddress;
};

type AddressesResponse = {
  addresses: CustomerAddress[];
};

export async function fetchCustomerAddresses() {
  const response = await addressRequest<AddressesResponse>("/customer-addresses");
  return response.addresses;
}

export async function createCustomerAddress(payload: AddressInput) {
  const response = await addressRequest<AddressResponse>("/customer-addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.address;
}

export async function updateCustomerAddress(addressId: string, payload: AddressInput) {
  const response = await addressRequest<AddressResponse>(`/customer-addresses/${addressId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return response.address;
}

export async function makeDefaultCustomerAddress(addressId: string) {
  const response = await addressRequest<AddressResponse>(`/customer-addresses/${addressId}/default`, {
    method: "PATCH",
  });
  return response.address;
}

export async function deleteCustomerAddress(addressId: string) {
  const response = await addressRequest<AddressResponse>(`/customer-addresses/${addressId}`, {
    method: "DELETE",
  });
  return response.address;
}

async function addressRequest<T>(path: string, options: RequestInit = {}) {
  const token = getCustomerToken();

  if (!token) {
    throw new Error("Sign in before managing addresses.");
  }

  return apiRequest<T>(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}
