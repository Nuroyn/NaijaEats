import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useCart } from "../context/CartContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { MenuItem, RestaurantListing } from "../models/restaurant";
import { getRestaurant } from "../services/restaurants";

export function RestaurantPage() {
  const { restaurantId = "" } = useParams();
  const { addItem, itemCount, restaurant: cartRestaurant } = useCart();
  const [restaurant, setRestaurant] = useState<RestaurantListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useDocumentTitle(restaurant ? `${restaurant.name} | NaijaEats` : "Restaurant | NaijaEats");

  useEffect(() => {
    let isMounted = true;

    async function loadRestaurant() {
      setIsLoading(true);
      setError("");

      try {
        const loadedRestaurant = await getRestaurant(restaurantId);

        if (isMounted) {
          setRestaurant(loadedRestaurant);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load this menu.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadRestaurant();

    return () => {
      isMounted = false;
    };
  }, [restaurantId]);

  const categories = useMemo(() => {
    return restaurant ? Array.from(new Set(restaurant.menu.map((item) => item.category))) : [];
  }, [restaurant]);

  function handleAddItem(item: MenuItem) {
    if (!restaurant) {
      return;
    }

    if (cartRestaurant && cartRestaurant.id !== restaurant.id) {
      const shouldReplace = window.confirm(`Start a new cart from ${restaurant.name}?`);

      if (!shouldReplace) {
        return;
      }
    }

    addItem(restaurant, item);
  }

  if (isLoading) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <h1>Loading menu</h1>
          <p>Fetching this restaurant from NaijaEats.</p>
        </section>
      </main>
    );
  }

  if (!restaurant) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <h1>Menu unavailable</h1>
          <p>{error || "This restaurant could not be found."}</p>
          <Link className="primary-action" to="/explore">Back to explore</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="screen restaurant-screen">
      <section className="restaurant-hero" style={restaurant.image ? { backgroundImage: `url(${restaurant.image})` } : undefined}>
        <Link to="/explore">Back</Link>
        <div>
          <p>{restaurant.tag}</p>
          <h1>{restaurant.name}</h1>
          <span>{restaurant.cuisine}</span>
        </div>
      </section>

      <section className="restaurant-meta">
        <span>{restaurant.estimatedDeliveryTime}</span>
        <span>{restaurant.deliveryFee}</span>
        <span>{restaurant.minimumOrder} min</span>
      </section>

      {categories.map((category) => (
        <section className="menu-section" key={category}>
          <h2>{category}</h2>
          {restaurant.menu
            .filter((item) => item.category === category)
            .map((item) => (
              <article className="menu-item" key={item.id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>{item.price}</strong>
                </div>
                <button disabled={!restaurant.isActive || !item.isAvailable} onClick={() => handleAddItem(item)} type="button">
                  {restaurant.isActive && item.isAvailable ? "Add" : "Off"}
                </button>
              </article>
            ))}
        </section>
      ))}

      {itemCount ? (
        <Link className="floating-cart" to="/cart">
          View cart <strong>{itemCount}</strong>
        </Link>
      ) : null}
    </main>
  );
}
