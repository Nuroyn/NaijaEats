import { apiRequest } from "./api";

const CUSTOMER_AUTH_KEY = "naijaeats.customerApp.auth";
export const CUSTOMER_AUTH_CHANGED_EVENT = "naijaeats.customerApp.authChanged";

export type CustomerAuth = {
  token: string;
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
};

type CustomerAuthResponse = {
  token: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
  };
};

export type CustomerSignupPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type CustomerLoginPayload = {
  email: string;
  password: string;
};

export async function signupCustomer(payload: CustomerSignupPayload) {
  const response = await apiRequest<CustomerAuthResponse>("/customer-auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return persistAuthResponse(response);
}

export async function loginCustomer(payload: CustomerLoginPayload) {
  const response = await apiRequest<CustomerAuthResponse>("/customer-auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return persistAuthResponse(response);
}

export async function fetchCurrentCustomer() {
  const token = getCustomerToken();

  if (!token) {
    return null;
  }

  const response = await apiRequest<CustomerAuthResponse>("/customer-auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return persistAuthResponse(response);
}

export function getCustomerAuth() {
  const storedAuth = window.localStorage.getItem(CUSTOMER_AUTH_KEY);

  if (!storedAuth) {
    return null;
  }

  try {
    return JSON.parse(storedAuth) as CustomerAuth;
  } catch {
    return null;
  }
}

export function getCustomerToken() {
  return getCustomerAuth()?.token ?? "";
}

export function clearCustomerAuth() {
  window.localStorage.removeItem(CUSTOMER_AUTH_KEY);
  window.dispatchEvent(new Event(CUSTOMER_AUTH_CHANGED_EVENT));
}

export function isCustomerAuthenticated() {
  return Boolean(getCustomerToken());
}

function persistAuthResponse(response: CustomerAuthResponse) {
  const auth: CustomerAuth = {
    token: response.token,
    id: response.user.id,
    fullName: response.user.fullName,
    email: response.user.email,
    phoneNumber: response.user.phoneNumber,
  };

  window.localStorage.setItem(CUSTOMER_AUTH_KEY, JSON.stringify(auth));
  window.dispatchEvent(new Event(CUSTOMER_AUTH_CHANGED_EVENT));
  return auth;
}
