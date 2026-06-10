import type { RestaurantListing } from "./restaurant";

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
