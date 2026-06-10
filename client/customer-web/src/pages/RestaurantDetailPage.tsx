import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useCart } from "../context/CartContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { type MenuItem, type RestaurantListing } from "../models/restaurant";
import { getRestaurant } from "../services/restaurants";

type RestaurantDetailPageProps = {
  restaurantId: string;
};

export function RestaurantDetailPage({ restaurantId }: RestaurantDetailPageProps) {
  const [restaurant, setRestaurant] = useState<RestaurantListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const {
    restaurant: cartRestaurant,
    items: cartItems,
    itemCount: cartCount,
    addItem,
    decrementItem,
  } = useCart();

  useDocumentTitle(restaurant ? `${restaurant.name} | NaijaEats` : "Restaurant not found | NaijaEats");

  useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    setLoadError("");

    getRestaurant(restaurantId)
      .then((loadedRestaurant) => {
        if (isMounted) {
          setRestaurant(loadedRestaurant);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setRestaurant(null);
          setLoadError(error instanceof Error ? error.message : "Unable to load this restaurant.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [restaurantId]);

  const menuCategories = useMemo(() => {
    if (!restaurant) {
      return [];
    }

    return Array.from(new Set(restaurant.menu.map((item) => item.category)));
  }, [restaurant]);

  function addToCart(item: MenuItem) {
    if (cartRestaurant && cartRestaurant.id !== restaurant?.id) {
      const shouldReplaceCart = window.confirm(
        `Your cart contains items from ${cartRestaurant.name}. Start a new order from ${restaurant?.name}?`,
      );

      if (!shouldReplaceCart) {
        return;
      }
    }

    if (restaurant) {
      addItem(restaurant, item);
    }
  }

  function removeFromCart(itemId: string) {
    decrementItem(itemId);
  }

  if (isLoading) {
    return (
      <main className="page-shell restaurants-page">
        <Header />
        <section className="content-band">
          <div className="empty-state">
            <h1>Loading menu</h1>
            <p>Fetching this restaurant's current available meals.</p>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  if (!restaurant) {
    return (
      <main className="page-shell restaurants-page">
        <Header />
        <section className="content-band">
          <div className="empty-state">
            <h1>{loadError ? "Menu unavailable" : "Restaurant not found"}</h1>
            <p>{loadError || "The restaurant link may be wrong or the restaurant is no longer listed."}</p>
            <Link className="profile-primary-action" to="/restaurants">
              Back to restaurants
            </Link>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="page-shell restaurant-detail-page">
      <Header />

      <section
        className="restaurant-detail-hero"
        style={{ backgroundImage: `url(${restaurant.image})` }}
        aria-labelledby="restaurant-detail-heading"
      >
        <div className="restaurant-detail-overlay" />
        <div className="restaurant-detail-hero-content">
          <Link to="/restaurants">Back to restaurants</Link>
          <p>{restaurant.tag}</p>
          <h1 id="restaurant-detail-heading">{restaurant.name}</h1>
          <span>{restaurant.cuisine}</span>

          <dl>
            <div>
              <dt>Rating</dt>
              <dd>{restaurant.rating}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{restaurant.estimatedDeliveryTime}</dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>{restaurant.deliveryFee}</dd>
            </div>
            <div>
              <dt>Minimum</dt>
              <dd>{restaurant.minimumOrder}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="restaurant-detail-layout" aria-label={`${restaurant.name} menu`}>
        <div className="menu-column">
          <div className="restaurant-info-strip">
            <span className={restaurant.isActive ? "open-status" : "closed-status"}>
              {restaurant.isActive ? "Open now" : "Closed"}
            </span>
            <span>{restaurant.address}</span>
          </div>

          {menuCategories.map((category) => (
            <section className="menu-section" key={category} aria-labelledby={`${category}-heading`}>
              <div className="profile-section-heading">
                <h2 id={`${category}-heading`}>{category}</h2>
                <span>{restaurant.menu.filter((item) => item.category === category).length} items</span>
              </div>

              <div className="menu-list">
                {restaurant.menu
                  .filter((item) => item.category === category)
                  .map((item) => (
                    <article className="menu-item" key={item.id}>
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <strong>{item.price}</strong>
                      </div>
                      <button
                        disabled={!restaurant.isActive || !item.isAvailable}
                        type="button"
                        onClick={() => addToCart(item)}
                      >
                        {item.isAvailable && restaurant.isActive ? "Add" : "Unavailable"}
                      </button>
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="cart-panel" aria-label="Current cart">
          <div className="profile-section-heading">
            <h2>Your order</h2>
            <span>{cartCount} items</span>
          </div>
          {cartRestaurant ? <p className="cart-restaurant-label">{cartRestaurant.name}</p> : null}

          {cartItems.length ? (
            <div className="cart-panel-items">
              {cartItems.map((cartItem) => (
                <article key={cartItem.item.id}>
                  <div>
                    <h3>{cartItem.item.name}</h3>
                    <span>{cartItem.item.price}</span>
                  </div>
                  <div className="quantity-control">
                    <button type="button" onClick={() => removeFromCart(cartItem.item.id)}>
                      -
                    </button>
                    <strong>{cartItem.quantity}</strong>
                    <button type="button" onClick={() => addToCart(cartItem.item)}>
                      +
                    </button>
                  </div>
                </article>
              ))}
              <Link className="checkout-action" to="/checkout">
                Go to checkout
              </Link>
            </div>
          ) : (
            <p className="cart-empty">Add menu items to start an order from this restaurant.</p>
          )}
        </aside>
      </section>

      <Footer />
    </main>
  );
}
