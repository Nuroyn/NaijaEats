export type OrderStatus = "new" | "accepted" | "preparing" | "ready" | "rejected";

export type RestaurantOrder = {
  id: string;
  customerName: string;
  items: string[];
  total: string;
  placedAt: string;
  status: OrderStatus;
};

export type RestaurantOrderDetailItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

export type RestaurantOrderTimelineItem = {
  label: string;
  status: "completed" | "pending";
  time: string | null;
};

export type RestaurantOrderDetail = {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes: string;
  total: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentReference: string;
  riderStatus: string;
  placedAt: string;
  updatedAt: string;
  items: RestaurantOrderDetailItem[];
  timeline: RestaurantOrderTimelineItem[];
};

export type MenuItem = {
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

export type MenuCategory = {
  id: string;
  name: string;
  sortOrder: number;
};
