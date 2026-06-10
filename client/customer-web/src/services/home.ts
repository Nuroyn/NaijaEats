import type { RestaurantListing } from "../models/restaurant";
import { apiGet, resolveMediaUrl } from "./api";

export type HomeContent = {
  categories: string[];
  offers: Array<{
    title: string;
    detail: string;
  }>;
  featuredRestaurants: RestaurantListing[];
  collections: Array<{
    id: string;
    title: string;
    detail: string;
  }>;
  steps: string[];
  benefits: Array<{
    title: string;
    detail: string;
  }>;
};

export async function getHomeContent() {
  const response = await apiGet<HomeContent>("/customer-home");

  return {
    ...response,
    featuredRestaurants: response.featuredRestaurants.map((restaurant) => ({
      ...restaurant,
      image: resolveMediaUrl(restaurant.image),
    })),
  };
}
