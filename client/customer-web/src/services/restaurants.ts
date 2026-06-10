import type { RestaurantListing } from "../models/restaurant";
import { apiGet, resolveMediaUrl } from "./api";

type RestaurantsResponse = {
  restaurants: RestaurantListing[];
};

type RestaurantResponse = {
  restaurant: RestaurantListing;
};

function normalizeRestaurant(restaurant: RestaurantListing): RestaurantListing {
  return {
    ...restaurant,
    image: resolveMediaUrl(restaurant.image),
    menu: restaurant.menu.map((item) => ({
      ...item,
      imageUrl: item.imageUrl ? resolveMediaUrl(item.imageUrl) : "",
    })),
  };
}

export async function getRestaurants() {
  const response = await apiGet<RestaurantsResponse>("/restaurants");
  return response.restaurants.map(normalizeRestaurant);
}

export async function getRestaurant(restaurantId: string) {
  const response = await apiGet<RestaurantResponse>(`/restaurants/${restaurantId}`);
  return normalizeRestaurant(response.restaurant);
}
