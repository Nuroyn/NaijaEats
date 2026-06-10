const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";
const AUTH_STORAGE_KEY = "naijaeats.restaurantDashboard.auth";

export type RestaurantAuthResponse = {
  token: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
  };
  vendor: {
    id: string;
    businessName: string;
    address: string;
    isActive: boolean;
  };
  staff: {
    id: string;
    role: string;
    access: string;
    status: string;
  } | null;
};

type LoginPayload = {
  email: string;
  password: string;
};

type SignupPayload = {
  restaurantName: string;
  ownerName: string;
  email: string;
  phone: string;
  password: string;
};

export type RestaurantProfileUpdatePayload = {
  restaurantName: string;
  address: string;
};

export type PasswordUpdatePayload = {
  currentPassword: string;
  newPassword: string;
};

type PasswordResetLinkResponse = {
  message: string;
  email: string;
  resetPath: string;
};

export type RestaurantEarnings = {
  availableBalance: number;
  todaySales: number;
  todayOrders: number;
  weekSales: number;
  weekOrders: number;
};

export type RestaurantSettings = {
  estimatedDeliveryTime: string;
  deliveryPrepTime: string;
  openingHours: string;
  minimumOrderAmount: string;
  restaurantPhone: string;
  address: string;
  taxRate: string;
  serviceFee: string;
  autoAcceptOrders: boolean;
  isActive: boolean;
};

export type RestaurantOverview = {
  todaySales: number;
  todayOrders: number;
  activeOrders: number;
  averagePrepTime: string;
  rating: string;
  ratingDetail: string;
};

export type RestaurantOrderHistoryItem = {
  id: string;
  customer: string;
  items: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

export type RestaurantDashboardOrder = {
  id: string;
  customerName: string;
  items: string[];
  total: string;
  placedAt: string;
  status: "new" | "accepted" | "preparing" | "ready" | "rejected";
};

export type RestaurantOrderDetail = {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes: string;
  total: string;
  status: "new" | "accepted" | "preparing" | "ready" | "rejected";
  paymentStatus: string;
  paymentReference: string;
  riderStatus: string;
  placedAt: string;
  updatedAt: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  timeline: {
    label: string;
    status: "completed" | "pending";
    time: string | null;
  }[];
};

export type RestaurantMenuItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: string;
  discountPrice: string;
  prepTime: string;
  imageUrl: string;
  isPopular: boolean;
  stockLimit: string;
  isAvailable: boolean;
  sortOrder: number;
};

export type RestaurantMenuCategory = {
  id: string;
  name: string;
  sortOrder: number;
};

export type SettlementAccount = {
  bankName: string;
  accountNumber: string;
  accountName: string;
  payoutSchedule: string;
};

export type VerificationItem = {
  key: string;
  label: string;
  status: string;
  documentName: string | null;
  documentMimeType: string | null;
  documentUrl: string | null;
  uploadedAt: string | null;
};

export type StaffMember = {
  id: string;
  name: string;
  email: string | null;
  role: string;
  access: string;
  status: string;
  invitePath: string | null;
  inviteExpiresAt: string | null;
};

export type StaffInvitePayload = {
  name: string;
  email: string;
  role: string;
  access: string;
};

export type StaffAccessUpdatePayload = {
  role: string;
  access: string;
};

type SettlementAccountResponse = {
  settlementAccount: SettlementAccount | null;
};

type OrderHistoryResponse = {
  orders: RestaurantOrderHistoryItem[];
};

type OrdersResponse = {
  orders: RestaurantDashboardOrder[];
};

type OrderResponse = {
  order: RestaurantDashboardOrder;
};

type OrderDetailResponse = {
  order: RestaurantOrderDetail;
};

type RestaurantSettingsResponse = {
  settings: RestaurantSettings;
};

type RestaurantOverviewResponse = {
  overview: RestaurantOverview;
};

type MenuItemsResponse = {
  menuItems: RestaurantMenuItem[];
};

type MenuItemResponse = {
  menuItem: RestaurantMenuItem;
};

type MenuCategoriesResponse = {
  categories: RestaurantMenuCategory[];
};

type MenuCategoryResponse = {
  category: RestaurantMenuCategory;
};

type StaffResponse = {
  staff: StaffMember[];
};

type StaffInviteResponse = {
  staffMember: StaffMember;
  invitePath: string;
};

export type StaffInvitation = {
  name: string;
  email: string;
  role: string;
  access: string;
  restaurantName: string;
};

type StaffInvitationResponse = {
  invitation: StaffInvitation;
};

type VerificationResponse = {
  verifications: VerificationItem[];
};

type VerificationUploadResponse = {
  verification: VerificationItem;
};

async function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(new Error("Unable to read file."));
    reader.readAsDataURL(file);
  });
}

async function postAuth(path: string, payload: LoginPayload | SignupPayload) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantAuthResponse> & {
    message?: string;
  };

  if (!response.ok || !data.token || !data.user || !data.vendor) {
    throw new Error(data.message ?? "Authentication failed.");
  }

  return data as RestaurantAuthResponse;
}

export function isRestaurantAuthenticated() {
  return Boolean(getRestaurantToken());
}

export async function loginRestaurant(payload: LoginPayload) {
  const auth = await postAuth("/restaurant-auth/login", payload);
  saveRestaurantAuth(auth);
  return auth;
}

export async function signupRestaurant(payload: SignupPayload) {
  const auth = await postAuth("/restaurant-auth/signup", payload);
  saveRestaurantAuth(auth);
  return auth;
}

export function saveRestaurantAuth(auth: RestaurantAuthResponse) {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  window.dispatchEvent(new Event("naijaeats.restaurantAuthChanged"));
}

export function signOutRestaurant() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}

export function getRestaurantAuth() {
  const rawAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);

  if (!rawAuth) {
    return null;
  }

  try {
    const auth = JSON.parse(rawAuth) as Partial<RestaurantAuthResponse>;

    if (!auth.token || !auth.user || !auth.vendor) {
      return null;
    }

    return auth as RestaurantAuthResponse;
  } catch {
    return null;
  }
}

export function getRestaurantToken() {
  return getRestaurantAuth()?.token ?? "";
}

export async function fetchRestaurantProfile() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantAuthResponse> & {
    message?: string;
  };

  if (!response.ok || !data.token || !data.user || !data.vendor) {
    throw new Error(data.message ?? "Unable to load restaurant profile.");
  }

  saveRestaurantAuth(data as RestaurantAuthResponse);
  return data as RestaurantAuthResponse;
}

export async function fetchRestaurantEarnings() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/earnings`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantEarnings> & {
    message?: string;
  };

  if (
    !response.ok ||
    typeof data.availableBalance !== "number" ||
    typeof data.todaySales !== "number" ||
    typeof data.todayOrders !== "number" ||
    typeof data.weekSales !== "number" ||
    typeof data.weekOrders !== "number"
  ) {
    throw new Error(data.message ?? "Unable to load restaurant earnings.");
  }

  return data as RestaurantEarnings;
}

export async function fetchRestaurantOrderHistory() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/order-history`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<OrderHistoryResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.orders)) {
    throw new Error(data.message ?? "Unable to load order history.");
  }

  return data as OrderHistoryResponse;
}

export async function fetchRestaurantOrders() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/orders`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<OrdersResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.orders)) {
    throw new Error(data.message ?? "Unable to load restaurant orders.");
  }

  return data as OrdersResponse;
}

export async function fetchRestaurantOrderDetail(orderId: string) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/orders/${orderId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<OrderDetailResponse> & {
    message?: string;
  };

  if (!response.ok || !data.order) {
    throw new Error(data.message ?? "Unable to load order details.");
  }

  return data as OrderDetailResponse;
}

export async function fetchRestaurantOverview() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/overview`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantOverviewResponse> & {
    message?: string;
  };

  if (!response.ok || !data.overview) {
    throw new Error(data.message ?? "Unable to load dashboard overview.");
  }

  return data as RestaurantOverviewResponse;
}

export async function updateRestaurantOrderStatus(
  orderId: string,
  status: RestaurantDashboardOrder["status"],
) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/orders/${orderId}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<OrderResponse> & {
    message?: string;
  };

  if (!response.ok || !data.order) {
    throw new Error(data.message ?? "Unable to update order status.");
  }

  return data as OrderResponse;
}

export async function fetchRestaurantSettings() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/settings`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantSettingsResponse> & {
    message?: string;
  };

  if (!response.ok || !data.settings) {
    throw new Error(data.message ?? "Unable to load restaurant settings.");
  }

  return data as RestaurantSettingsResponse;
}

export async function fetchRestaurantMenuItems() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemsResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.menuItems)) {
    throw new Error(data.message ?? "Unable to load restaurant menu.");
  }

  return data as MenuItemsResponse;
}

export async function fetchRestaurantMenuCategories() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-categories`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuCategoriesResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.categories)) {
    throw new Error(data.message ?? "Unable to load menu categories.");
  }

  return data as MenuCategoriesResponse;
}

export async function createRestaurantMenuCategory(name: string) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-categories`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuCategoryResponse> & {
    message?: string;
  };

  if (!response.ok || !data.category) {
    throw new Error(data.message ?? "Unable to create menu category.");
  }

  return data as MenuCategoryResponse;
}

export async function deleteRestaurantMenuCategory(categoryId: string) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-categories/${categoryId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuCategoryResponse> & {
    message?: string;
  };

  if (!response.ok || !data.category) {
    throw new Error(data.message ?? "Unable to delete menu category.");
  }

  return data as MenuCategoryResponse;
}

export async function createRestaurantMenuItem(payload: Omit<RestaurantMenuItem, "id" | "imageUrl" | "sortOrder">) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemResponse> & {
    message?: string;
  };

  if (!response.ok || !data.menuItem) {
    throw new Error(data.message ?? "Unable to add menu item.");
  }

  return data as MenuItemResponse;
}

export async function updateRestaurantMenuItem(payload: RestaurantMenuItem) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items/${payload.id}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemResponse> & {
    message?: string;
  };

  if (!response.ok || !data.menuItem) {
    throw new Error(data.message ?? "Unable to update menu item.");
  }

  return data as MenuItemResponse;
}

export async function updateRestaurantMenuItemAvailability(itemId: string, isAvailable: boolean) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items/${itemId}/availability`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ isAvailable }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemResponse> & {
    message?: string;
  };

  if (!response.ok || !data.menuItem) {
    throw new Error(data.message ?? "Unable to update item availability.");
  }

  return data as MenuItemResponse;
}

export async function deleteRestaurantMenuItem(itemId: string) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items/${itemId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemResponse> & {
    message?: string;
  };

  if (!response.ok || !data.menuItem) {
    throw new Error(data.message ?? "Unable to delete menu item.");
  }

  return data as MenuItemResponse;
}

export async function uploadRestaurantMenuItemPhoto(itemId: string, file: File) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const fileData = await fileToBase64(file);

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items/${itemId}/photo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      fileData,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemResponse> & {
    message?: string;
  };

  if (!response.ok || !data.menuItem) {
    throw new Error(data.message ?? "Unable to upload meal photo.");
  }

  return data as MenuItemResponse;
}

export async function reorderRestaurantMenuItems(itemIds: string[]) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/menu-items-order`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ itemIds }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<MenuItemsResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.menuItems)) {
    throw new Error(data.message ?? "Unable to reorder menu items.");
  }

  return data as MenuItemsResponse;
}

export async function updateRestaurantSettings(payload: Omit<RestaurantSettings, "isActive">) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/settings`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantSettingsResponse> & {
    message?: string;
  };

  if (!response.ok || !data.settings) {
    throw new Error(data.message ?? "Unable to update restaurant settings.");
  }

  return data as RestaurantSettingsResponse;
}

export async function downloadRestaurantOrderReport() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/order-history/report`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data.message ?? "Unable to download order report.");
  }

  return response.blob();
}

export async function fetchSettlementAccount() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/settlement-account`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<SettlementAccountResponse> & {
    message?: string;
  };

  if (!response.ok || !("settlementAccount" in data)) {
    throw new Error(data.message ?? "Unable to load settlement account.");
  }

  return data as SettlementAccountResponse;
}

export async function fetchVerificationStatus() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/verifications`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<VerificationResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.verifications)) {
    throw new Error(data.message ?? "Unable to load verification status.");
  }

  return data as VerificationResponse;
}

export async function uploadVerificationDocument(itemKey: string, file: File) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const fileData = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };

    reader.onerror = () => reject(new Error("Unable to read document."));
    reader.readAsDataURL(file);
  });

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/verifications/${itemKey}/document`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      fileData,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<VerificationUploadResponse> & {
    message?: string;
  };

  if (!response.ok || !data.verification) {
    throw new Error(data.message ?? "Unable to upload verification document.");
  }

  return data as VerificationUploadResponse;
}

export async function fetchStaffMembers() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<StaffResponse> & {
    message?: string;
  };

  if (!response.ok || !Array.isArray(data.staff)) {
    throw new Error(data.message ?? "Unable to load staff access.");
  }

  return data as StaffResponse;
}

export async function inviteStaffMember(payload: StaffInvitePayload) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<StaffInviteResponse> & {
    message?: string;
  };

  if (!response.ok || !data.staffMember) {
    throw new Error(data.message ?? "Unable to invite staff member.");
  }

  return data as StaffInviteResponse;
}

export async function updateStaffMemberAccess(staffId: string, payload: StaffAccessUpdatePayload) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff/${staffId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<StaffInviteResponse> & {
    message?: string;
  };

  if (!response.ok || !data.staffMember) {
    throw new Error(data.message ?? "Unable to update staff access.");
  }

  return data as Pick<StaffInviteResponse, "staffMember">;
}

export async function removeStaffMember(staffId: string) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff/${staffId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<StaffInviteResponse> & {
    message?: string;
  };

  if (!response.ok || !data.staffMember) {
    throw new Error(data.message ?? "Unable to remove staff member.");
  }

  return data as Pick<StaffInviteResponse, "staffMember">;
}

export async function fetchStaffInvitation(token: string) {
  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff-invitations/${token}`);

  const data = (await response.json().catch(() => ({}))) as Partial<StaffInvitationResponse> & {
    message?: string;
  };

  if (!response.ok || !data.invitation) {
    throw new Error(data.message ?? "Unable to load staff invitation.");
  }

  return data as StaffInvitationResponse;
}

export async function acceptStaffInvitation(token: string, payload: { phone: string; password: string }) {
  const response = await fetch(`${API_BASE_URL}/restaurant-auth/staff-invitations/${token}/accept`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantAuthResponse> & {
    message?: string;
  };

  if (!response.ok || !data.token || !data.user || !data.vendor) {
    throw new Error(data.message ?? "Unable to accept staff invitation.");
  }

  saveRestaurantAuth(data as RestaurantAuthResponse);
  return data as RestaurantAuthResponse;
}

export async function updateSettlementAccount(payload: SettlementAccount) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/settlement-account`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<SettlementAccountResponse> & {
    message?: string;
  };

  if (!response.ok || !data.settlementAccount) {
    throw new Error(data.message ?? "Unable to update settlement account.");
  }

  return data as { settlementAccount: SettlementAccount };
}

export async function updateRestaurantProfile(payload: RestaurantProfileUpdatePayload) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/profile`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantAuthResponse> & {
    message?: string;
  };

  if (!response.ok || !data.token || !data.user || !data.vendor) {
    throw new Error(data.message ?? "Unable to update restaurant profile.");
  }

  saveRestaurantAuth(data as RestaurantAuthResponse);
  return data as RestaurantAuthResponse;
}

export async function updateRestaurantPassword(payload: PasswordUpdatePayload) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/password`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to update password.");
  }

  return {
    message: data.message ?? "Password updated successfully.",
  };
}

export async function requestRestaurantPasswordResetLink() {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/password-reset-link`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as Partial<PasswordResetLinkResponse> & {
    message?: string;
  };

  if (!response.ok || !data.message || !data.email || !data.resetPath) {
    throw new Error(data.message ?? "Unable to send password reset link.");
  }

  return data as PasswordResetLinkResponse;
}

export async function resetRestaurantPassword(token: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/restaurant-auth/password-reset/${token}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to reset password.");
  }

  return {
    message: data.message ?? "Password updated successfully.",
  };
}

export async function updateRestaurantAvailability(isActive: boolean) {
  const token = getRestaurantToken();

  if (!token) {
    throw new Error("Restaurant authentication is required.");
  }

  const response = await fetch(`${API_BASE_URL}/restaurant-auth/availability`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ isActive }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<RestaurantAuthResponse> & {
    message?: string;
  };

  if (!response.ok || !data.token || !data.user || !data.vendor) {
    throw new Error(data.message ?? "Unable to update restaurant availability.");
  }

  saveRestaurantAuth(data as RestaurantAuthResponse);
  return data as RestaurantAuthResponse;
}
