import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { RestaurantListing } from "../models/restaurant";
import { getRestaurants } from "../services/restaurants";

const collectionFilters = {
  lunch: {
    title: "Best for lunch",
    detail: "Available rice and grill meals suited to a quick lunch.",
    matches: (restaurant: RestaurantListing) =>
      restaurant.isActive &&
      restaurant.menu.some((item) => item.isAvailable && ["Rice", "Grills", "Popular"].includes(item.category)),
  },
  budget: {
    title: "Under ₦5,000",
    detail: "Restaurants with at least one available meal priced at ₦5,000 or less.",
    matches: (restaurant: RestaurantListing) =>
      restaurant.isActive &&
      restaurant.menu.some((item) => item.isAvailable && parseNaira(item.price) <= 5000),
  },
  buka: {
    title: "Buka favorites",
    detail: "Buka-style meals including amala, swallow, soups, and local staples.",
    matches: (restaurant: RestaurantListing) => {
      const searchableMeals = `${restaurant.name} ${restaurant.cuisine} ${restaurant.menu.map((item) => item.name).join(" ")}`.toLowerCase();
      return restaurant.isActive && ["buka", "amala", "swallow", "ewedu", "gbegiri"].some((term) => searchableMeals.includes(term));
    },
  },
  fast: {
    title: "Fast delivery picks",
    detail: "Active restaurants whose estimated delivery starts within 25 minutes.",
    matches: (restaurant: RestaurantListing) =>
      restaurant.isActive && parseInt(restaurant.estimatedDeliveryTime, 10) <= 25,
  },
} as const;

type CollectionId = keyof typeof collectionFilters;

export function RestaurantsPage() {
  useDocumentTitle("Restaurants | NaijaEats");

  const [searchParams, setSearchParams] = useSearchParams();
  const collectionId = searchParams.get("collection") as CollectionId | null;
  const selectedCollection = collectionId && collectionId in collectionFilters ? collectionFilters[collectionId] : null;
  const categoryParam = searchParams.get("category");
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [restaurantList, setRestaurantList] = useState<RestaurantListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    void loadRestaurants();

    return () => {
      isMounted = false;
    };

    async function loadRestaurants() {
      setIsLoading(true);
      setLoadError("");

      try {
        const loadedRestaurants = await getRestaurants();

        if (isMounted) {
          setRestaurantList(loadedRestaurants);
        }
      } catch (error) {
        if (isMounted) {
          setRestaurantList([]);
          setLoadError(error instanceof Error ? error.message : "Unable to load restaurants.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
  }, []);

  const restaurantCategories = useMemo(() => {
    const categories = restaurantList.flatMap((restaurant) => {
      return restaurant.menu.filter((item) => item.isAvailable).map((item) => item.category);
    });

    return ["All", ...Array.from(new Set(categories))];
  }, [restaurantList]);
  const selectedCategory = categoryParam && restaurantCategories.includes(categoryParam) ? categoryParam : "All";

  const filteredRestaurants = useMemo(() => {
    const normalizedSearch = submittedSearch.trim().toLowerCase();

    return restaurantList.filter((restaurant) => {
      const matchesCollection = !selectedCollection || selectedCollection.matches(restaurant);
      const matchesCategory = selectedCategory === "All" || restaurant.menu.some((item) => {
        return item.isAvailable && normalizeCategory(item.category) === normalizeCategory(selectedCategory);
      });
      const matchesSearch =
        !normalizedSearch ||
        restaurant.name.toLowerCase().includes(normalizedSearch) ||
        restaurant.cuisine.toLowerCase().includes(normalizedSearch) ||
        restaurant.menu.some((item) => item.name.toLowerCase().includes(normalizedSearch));

      return matchesCollection && matchesCategory && matchesSearch;
    });
  }, [restaurantList, selectedCategory, selectedCollection, submittedSearch]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(searchTerm);
  }

  function updateCategory(category: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (category === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", category);
    }

    setSearchParams(nextParams);
  }

  function clearCollection() {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("collection");
    setSearchParams(nextParams);
  }

  return (
    <main className="page-shell restaurants-page">
      <Header />

      <section className="restaurants-hero" aria-labelledby="restaurants-heading">
        <div>
          <p>Restaurants</p>
          <h1 id="restaurants-heading">Find Nigerian food near you.</h1>
          <span>Search local kitchens, compare delivery time, and choose what fits your craving.</span>
        </div>

        <form className="restaurants-search" onSubmit={handleSearchSubmit}>
          <label htmlFor="restaurant-search">Search restaurants or meals</label>
          <div>
            <input
              id="restaurant-search"
              name="restaurantSearch"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Jollof, amala, suya..."
              type="search"
              value={searchTerm}
            />
            <button type="submit">Search</button>
          </div>
        </form>
      </section>

      {selectedCollection ? (
        <section className="active-collection" aria-label="Selected collection">
          <div>
            <p>Collection</p>
            <strong>{selectedCollection.title}</strong>
            <span>{selectedCollection.detail}</span>
          </div>
          <button type="button" onClick={clearCollection}>
            Clear collection
          </button>
        </section>
      ) : null}

      <section className="restaurants-toolbar" aria-label="Restaurant filters">
        <div className="category-list">
          {restaurantCategories.map((category) => (
            <button
              className={category === selectedCategory ? "is-selected" : ""}
              key={category}
              onClick={() => updateCategory(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>

        <span>{filteredRestaurants.length} restaurants</span>
      </section>

      <section className="content-band restaurants-results" aria-label="Restaurant results">
        {isLoading ? (
          <div className="empty-state">
            <h2>Loading restaurants</h2>
            <p>Fetching available kitchens and menus.</p>
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <h2>Restaurants unavailable</h2>
            <p>{loadError}</p>
            <button type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : filteredRestaurants.length ? (
          <div className="restaurant-grid">
            {filteredRestaurants.map((restaurant) => (
              <article className="restaurant-card restaurant-listing-card" key={restaurant.id}>
                {restaurant.image ? <img src={restaurant.image} alt="" /> : <span className="restaurant-image-placeholder" />}
                <div>
                  <div className="restaurant-title-row">
                    <h2>{restaurant.name}</h2>
                    <span>{restaurant.rating}</span>
                  </div>
                  <p>{restaurant.cuisine}</p>
                </div>
                <dl>
                  <div>
                    <dt>ETA</dt>
                    <dd>{restaurant.estimatedDeliveryTime}</dd>
                  </div>
                  <div>
                    <dt>Fee</dt>
                    <dd>{restaurant.deliveryFee}</dd>
                  </div>
                </dl>
                <div className="restaurant-card-footer">
                  <span className={restaurant.isActive ? "open-status" : "closed-status"}>
                    {restaurant.isActive ? "Open now" : "Closed"}
                  </span>
                  <Link to={`/restaurants/${restaurant.id}`}>View menu</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No restaurants found</h2>
            <p>Try another meal, restaurant name, or category.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSubmittedSearch("");
                setSearchParams({});
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}

function parseNaira(value: string) {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}

function normalizeCategory(category: string) {
  return category.trim().toLowerCase().replace(/s$/, "");
}
