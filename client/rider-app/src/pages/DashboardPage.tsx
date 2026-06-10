import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { DeliveryCard } from "../components/DeliveryCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { DeliveryOffer } from "../models/delivery";
import { fetchDeliveries } from "../services/deliveries";
import { formatNaira } from "../utils/currency";

export function DashboardPage() {
  useDocumentTitle("Rider Dashboard | NaijaEats");
  const [deliveries, setDeliveries] = useState<DeliveryOffer[]>([]);

  useEffect(() => {
    void fetchDeliveries().then(setDeliveries);
  }, []);

  const activeDeliveries = deliveries.filter((delivery) => delivery.status !== "delivered");
  const todaysEarnings = useMemo(() => {
    return deliveries
      .filter((delivery) => delivery.status === "delivered")
      .reduce((total, delivery) => total + delivery.fare + delivery.tip, 0);
  }, [deliveries]);

  return (
    <main className="screen dashboard-screen">
      <section className="dashboard-hero" aria-labelledby="dashboard-heading">
        <div>
          <p>Online</p>
          <h1 id="dashboard-heading">Ready for your next delivery.</h1>
        </div>
        <button type="button">Go offline</button>
      </section>

      <section className="metric-grid" aria-label="Today">
        <article>
          <span>Active jobs</span>
          <strong>{activeDeliveries.length}</strong>
        </article>
        <article>
          <span>Today earned</span>
          <strong>{formatNaira(todaysEarnings)}</strong>
        </article>
      </section>

      <section className="section-stack" aria-labelledby="next-jobs-heading">
        <div className="section-heading">
          <h2 id="next-jobs-heading">Priority jobs</h2>
          <Link to="/deliveries">View all</Link>
        </div>
        {activeDeliveries.slice(0, 3).map((delivery) => (
          <DeliveryCard delivery={delivery} key={delivery.id} />
        ))}
      </section>
    </main>
  );
}
