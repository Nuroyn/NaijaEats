import type { HomeContent } from "../models/home";
import { apiRequest, resolveMediaUrl } from "./api";

export async function getHomeContent() {
  const response = await apiRequest<HomeContent>("/customer-home");

  return {
    ...response,
    featuredRestaurants: response.featuredRestaurants.map((restaurant) => ({
      ...restaurant,
      image: resolveMediaUrl(restaurant.image),
    })),
  };
}
