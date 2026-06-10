import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import heroImage from "../assets/home-hero.jpg";
import appStoreBadge from "../assets/app-store-badge.svg";
import googlePlayBadge from "../assets/google-play-badge.svg";
import { getHomeContent, type HomeContent } from "../services/home";

const emptyHomeContent: HomeContent = {
  categories: [],
  offers: [],
  featuredRestaurants: [],
  collections: [],
  steps: [],
  benefits: [],
};

export function HomePage() {
  useDocumentTitle("NaijaEats");

  const [deliveryAddress, setDeliveryAddress] = useState(() => {
    return window.localStorage.getItem("naijaeats.deliveryAddress") ?? "";
  });
  const [submittedAddress, setSubmittedAddress] = useState(() => {
    return window.localStorage.getItem("naijaeats.deliveryAddress") ?? "";
  });
  const [addressError, setAddressError] = useState("");
  const [homeContent, setHomeContent] = useState<HomeContent>(emptyHomeContent);
  const [isLoadingHome, setIsLoadingHome] = useState(true);
  const [homeError, setHomeError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadHomeContent() {
      setIsLoadingHome(true);
      setHomeError("");

      try {
        const content = await getHomeContent();

        if (isMounted) {
          setHomeContent(content);
        }
      } catch (error) {
        if (isMounted) {
          setHomeError(error instanceof Error ? error.message : "Unable to load homepage content.");
        }
      } finally {
        if (isMounted) {
          setIsLoadingHome(false);
        }
      }
    }

    void loadHomeContent();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleAddressSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedAddress = deliveryAddress.trim();

    if (trimmedAddress.length < 5) {
      setAddressError("Enter a fuller delivery address.");
      return;
    }

    setAddressError("");
    setDeliveryAddress(trimmedAddress);
    setSubmittedAddress(trimmedAddress);
    window.localStorage.setItem("naijaeats.deliveryAddress", trimmedAddress);
  }

  return (
    <main className="page-shell">
      <Header />

      <section
        className="hero"
        style={{ backgroundImage: `url(${heroImage})` }}
        aria-label="Fresh Nigerian dishes"
      >
        <div className="hero-overlay" />

        <div className="hero-content">
          <p>Fresh Nigerian meals</p>
          <h1>Order food from restaurants near you.</h1>
          <form className="search-bar" onSubmit={handleAddressSubmit}>
            <label htmlFor="delivery-address">Delivery address</label>
            <div>
              <input
                id="delivery-address"
                name="deliveryAddress"
                onChange={(event) => setDeliveryAddress(event.target.value)}
                placeholder="Enter your delivery address"
                type="text"
                value={deliveryAddress}
              />
              <button type="submit">Find food</button>
            </div>
            {addressError ? <span className="form-error">{addressError}</span> : null}
          </form>
        </div>
      </section>

      {submittedAddress ? (
        <section className="search-status" aria-live="polite">
          <strong>Delivering to:</strong>
          <span>{submittedAddress}</span>
          <button type="button" onClick={() => setDeliveryAddress("")}>
            Change
          </button>
        </section>
      ) : null}

      <section className="content-band category-band" aria-labelledby="category-heading">
        <div className="section-heading">
          <p>Browse by craving</p>
          <h2 id="category-heading">Popular categories</h2>
        </div>

        <div className="category-list">
          {homeContent.categories.map((category) => (
            <Link key={category} to={`/restaurants?category=${encodeURIComponent(category)}`}>
              {category}
            </Link>
          ))}
        </div>
      </section>

      <section className="content-band offer-grid" aria-label="Current offers">
        {homeContent.offers.map((offer) => (
          <article key={offer.title}>
            <h2>{offer.title}</h2>
            <p>{offer.detail}</p>
          </article>
        ))}
      </section>

      <section className="content-band" aria-labelledby="featured-heading">
        <div className="section-heading">
          <p>Near you</p>
          <h2 id="featured-heading">
            {submittedAddress ? `Restaurants near ${submittedAddress}` : "Featured restaurants"}
          </h2>
        </div>

        {isLoadingHome ? (
          <div className="empty-state">
            <h3>Loading restaurants</h3>
            <p>Fetching featured kitchens from NaijaEats.</p>
          </div>
        ) : homeError ? (
          <div className="empty-state">
            <h3>Homepage content unavailable</h3>
            <p>{homeError}</p>
          </div>
        ) : (
          <div className="restaurant-grid">
            {homeContent.featuredRestaurants.map((restaurant) => (
              <Link className="restaurant-card" key={restaurant.id} to={`/restaurants/${restaurant.id}`}>
                {restaurant.image ? <img src={restaurant.image} alt="" /> : <span className="restaurant-image-placeholder" />}
                <div>
                  <div className="restaurant-title-row">
                    <h3>{restaurant.name}</h3>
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
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="content-band" aria-labelledby="collection-heading">
        <div className="section-heading">
          <p>Collections</p>
          <h2 id="collection-heading">Find food by mood</h2>
        </div>

        <div className="collection-grid">
          {homeContent.collections.map((collection) => (
            <article key={collection.title}>
              <h3>{collection.title}</h3>
              <p>{collection.detail}</p>
              <Link to={`/restaurants?collection=${collection.id}`}>Explore</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="content-band order-flow" aria-labelledby="flow-heading">
        <div className="section-heading">
          <p>How it works</p>
          <h2 id="flow-heading">From craving to delivery</h2>
        </div>

        <ol>
          {homeContent.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="content-band benefits-section" aria-labelledby="benefit-heading">
        <div className="section-heading">
          <p>Why NaijaEats</p>
          <h2 id="benefit-heading">Built for repeat ordering</h2>
        </div>

        <div className="benefit-grid">
          {homeContent.benefits.map((benefit) => (
            <article key={benefit.title}>
              <h3>{benefit.title}</h3>
              <p>{benefit.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="content-band app-download" aria-label="Download the NaijaEats app">
        <div>
          <p>NaijaEats mobile</p>
          <h2>Order faster from your phone.</h2>
          <span>Save addresses, reorder meals, and follow deliveries on the go.</span>
        </div>

        <div className="store-actions">
          <button type="button" aria-label="Download on the App Store">
            <img src={appStoreBadge} alt="" />
          </button>
          <button type="button" aria-label="Get it on Google Play">
            <img src={googlePlayBadge} alt="" />
          </button>
        </div>
      </section>

      <section className="content-band ecosystem-section" aria-labelledby="ecosystem-heading">
        <div className="section-heading ecosystem-heading">
          <p>Join the network</p>
          <h2 id="ecosystem-heading">More than customer ordering</h2>
        </div>

        <div className="ecosystem-band">
          <article>
            <p>For restaurants</p>
            <h3>Reach more customers with your menu.</h3>
            <button type="button">Join as a restaurant</button>
          </article>

          <article>
            <p>For riders</p>
            <h3>Deliver orders and earn on your schedule.</h3>
            <button type="button">Become a rider</button>
          </article>
        </div>
      </section>

      <Footer />
    </main>
  );
}
