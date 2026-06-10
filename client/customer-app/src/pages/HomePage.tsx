import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { RestaurantCard } from "../components/RestaurantCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { HomeContent } from "../models/home";
import { getHomeContent } from "../services/home";

const emptyContent: HomeContent = {
  categories: [],
  offers: [],
  featuredRestaurants: [],
  collections: [],
  steps: [],
  benefits: [],
};

export function HomePage() {
  useDocumentTitle("NaijaEats");
  const [content, setContent] = useState<HomeContent>(emptyContent);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadHome() {
      setIsLoading(true);
      setError("");

      try {
        const nextContent = await getHomeContent();

        if (isMounted) {
          setContent(nextContent);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load NaijaEats.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadHome();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="screen home-screen">
      <section className="home-hero" aria-labelledby="home-heading">
        <p>NaijaEats</p>
        <h1 id="home-heading">Nigerian meals, ready when you are.</h1>
        <Link to="/explore">Find food</Link>
      </section>

      {error ? (
        <section className="empty-panel">
          <h2>Backend unavailable</h2>
          <p>{error}</p>
        </section>
      ) : null}

      <section className="horizontal-section" aria-label="Categories">
        <div className="section-heading">
          <h2>Cravings</h2>
          <Link to="/explore">All</Link>
        </div>
        <div className="chip-row">
          {isLoading ? <span className="chip">Loading</span> : null}
          {content.categories.map((category) => (
            <Link className="chip" key={category} to={`/explore?category=${encodeURIComponent(category)}`}>
              {category}
            </Link>
          ))}
        </div>
      </section>

      <section className="offer-strip" aria-label="Highlights">
        {content.offers.map((offer) => (
          <article key={offer.title}>
            <strong>{offer.title}</strong>
            <span>{offer.detail}</span>
          </article>
        ))}
      </section>

      <section className="stack-section" aria-labelledby="featured-heading">
        <div className="section-heading">
          <h2 id="featured-heading">Featured restaurants</h2>
          <Link to="/explore">See all</Link>
        </div>
        <div className="restaurant-stack">
          {content.featuredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>

      <section className="collection-section" aria-labelledby="collections-heading">
        <h2 id="collections-heading">Collections</h2>
        <div className="collection-grid">
          {content.collections.map((collection) => (
            <Link key={collection.id} to={`/explore?collection=${collection.id}`}>
              <strong>{collection.title}</strong>
              <span>{collection.detail}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
