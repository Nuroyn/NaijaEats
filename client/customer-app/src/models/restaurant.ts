export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: string;
  isAvailable: boolean;
  category: string;
  discountPrice?: string;
  imageUrl?: string;
  isPopular?: boolean;
  stockLimit?: number | null;
};

export type RestaurantListing = {
  id: string;
  name: string;
  cuisine: string;
  deliveryFee: string;
  estimatedDeliveryTime: string;
  image: string;
  isActive: boolean;
  rating: string;
  tag: string;
  address: string;
  minimumOrder: string;
  menu: MenuItem[];
};
