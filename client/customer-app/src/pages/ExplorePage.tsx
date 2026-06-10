import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { RestaurantCard } from "../components/RestaurantCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { RestaurantListing } from "../models/restaurant";
import { getRestaurants } from "../services/restaurants";
import { parseNaira } from "../utils/currency";

const collections = {
  lunch: (restaurant: RestaurantListing) =>
    restaurant.isActive && restaurant.menu.some((item) => item.isAvailable && ["Rice", "Grills", "Popular"].includes(item.category)),
  budget: (restaurant: RestaurantListing) =>
    restaurant.isActive && restaurant.menu.some((item) => item.isAvailable && parseNaira(item.price) <= 5000),
  buka: (restaurant: RestaurantListing) => {
    const searchable = `${restaurant.name} ${restaurant.cuisine} ${restaurant.menu.map((item) => item.name).join(" ")}`.toLowerCase();
    return restaurant.isActive && ["buka", "amala", "swallow", "ewedu", "gbegiri"].some((term) => searchable.includes(term));
  },
  fast: (restaurant: RestaurantListing) => restaurant.isActive && Number.parseInt(restaurant.estimatedDeliveryTime, 10) <= 25,
} as const;

export function ExplorePage() {
  useDocumentTitle("Explore | NaijaEats");
  const [searchParams, setSearchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState<RestaurantListing[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const categoryParam = searchParams.get("category") ?? "All";
  const collectionParam = searchParams.get("collection") as keyof typeof collections | null;

  useEffect(() => {
    let isMounted = true;

    async function loadRestaurants() {
      setIsLoading(true);
      setError("");

      try {
        const loadedRestaurants = await getRestaurants();

        if (isMounted) {
          setRestaurants(loadedRestaurants);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load restaurants.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadRestaurants();

    return () => {
      isMounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const availableCategories = restaurants.flatMap((restaurant) => {
      return restaurant.menu.filter((item) => item.isAvailable).map((item) => item.category);
    });
    return ["All", ...Array.from(new Set(availableCategories))];
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return restaurants.filter((restaurant) => {
      const matchesCategory =
        categoryParam === "All" ||
        restaurant.menu.some((item) => item.isAvailable && normalizeCategory(item.category) === normalizeCategory(categoryParam));
      const matchesCollection = !collectionParam || !collections[collectionParam] || collections[collectionParam](restaurant);
      const matchesSearch =
        !normalizedSearch ||
        restaurant.name.toLowerCase().includes(normalizedSearch) ||
        restaurant.cuisine.toLowerCase().includes(normalizedSearch) ||
        restaurant.menu.some((item) => item.name.toLowerCase().includes(normalizedSearch));

      return matchesCategory && matchesCollection && matchesSearch;
    });
  }, [categoryParam, collectionParam, restaurants, searchTerm]);

  function selectCategory(category: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (category === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", category);
    }

    setSearchParams(nextParams);
  }

  return (
    <main className="screen explore-screen">
      <section className="screen-header">
        <p>Explore</p>
        <h1>Find your next meal</h1>
        <input
          aria-label="Search restaurants or meals"
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search jollof, amala, suya..."
          type="search"
          value={searchTerm}
        />
      </section>

      <div className="chip-row sticky-chips">
        {categories.map((category) => (
          <button className={category === categoryParam ? "is-selected" : ""} key={category} onClick={() => selectCategory(category)} type="button">
            {category}
          </button>
        ))}
      </div>

      {isLoading ? (
        <section className="empty-panel">
          <h2>Loading restaurants</h2>
          <p>Fetching available kitchens and menus.</p>
        </section>
      ) : error ? (
        <section className="empty-panel">
          <h2>Restaurants unavailable</h2>
          <p>{error}</p>
        </section>
      ) : (
        <section className="restaurant-stack" aria-label="Restaurant results">
          {filteredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
          {!filteredRestaurants.length ? (
            <div className="empty-panel">
              <h2>No matches</h2>
              <p>Try another search or category.</p>
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}

function normalizeCategory(category: string) {
  return category.trim().toLowerCase().replace(/s$/, "");
}
