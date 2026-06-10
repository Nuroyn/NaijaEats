import { apiRequest } from "./api";

const RIDER_AUTH_KEY = "naijaeats.riderApp.auth";
export const RIDER_AUTH_CHANGED_EVENT = "naijaeats.riderApp.authChanged";

export type RiderAuth = {
  token: string;
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
};

type RiderAuthResponse = {
  token: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
  };
};

export async function signupRider(payload: { fullName: string; email: string; phone: string; password: string }) {
  const response = await apiRequest<RiderAuthResponse>("/rider-auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return persistAuthResponse(response);
}

export async function loginRider(payload: { email: string; password: string }) {
  const response = await apiRequest<RiderAuthResponse>("/rider-auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return persistAuthResponse(response);
}

export function getRiderAuth() {
  const storedAuth = window.localStorage.getItem(RIDER_AUTH_KEY);

  if (!storedAuth) {
    return null;
  }

  try {
    return JSON.parse(storedAuth) as RiderAuth;
  } catch {
    return null;
  }
}

export function getRiderToken() {
  return getRiderAuth()?.token ?? "";
}

export function isRiderAuthenticated() {
  return Boolean(getRiderToken());
}

export function clearRiderAuth() {
  window.localStorage.removeItem(RIDER_AUTH_KEY);
  window.dispatchEvent(new Event(RIDER_AUTH_CHANGED_EVENT));
}

function persistAuthResponse(response: RiderAuthResponse) {
  const auth: RiderAuth = {
    token: response.token,
    id: response.user.id,
    fullName: response.user.fullName,
    email: response.user.email,
    phoneNumber: response.user.phoneNumber,
  };

  window.localStorage.setItem(RIDER_AUTH_KEY, JSON.stringify(auth));
  window.dispatchEvent(new Event(RIDER_AUTH_CHANGED_EVENT));
  return auth;
}
