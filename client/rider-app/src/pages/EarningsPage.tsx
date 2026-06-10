import { useEffect, useMemo, useState } from "react";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { DeliveryOffer } from "../models/delivery";
import { fetchDeliveries } from "../services/deliveries";
import { formatNaira } from "../utils/currency";

export function EarningsPage() {
  useDocumentTitle("Earnings | NaijaEats Rider");
  const [deliveries, setDeliveries] = useState<DeliveryOffer[]>([]);
  const completedDeliveries = deliveries.filter((delivery) => delivery.status === "delivered");
  const totals = useMemo(() => {
    return completedDeliveries.reduce(
      (summary, delivery) => ({
        fare: summary.fare + delivery.fare,
        tip: summary.tip + delivery.tip,
      }),
      { fare: 0, tip: 0 },
    );
  }, [completedDeliveries]);

  useEffect(() => {
    void fetchDeliveries().then(setDeliveries);
  }, []);

  return (
    <main className="screen">
      <section className="screen-header">
        <p>Earnings</p>
        <h1>{formatNaira(totals.fare + totals.tip)}</h1>
      </section>

      <section className="metric-grid">
        <article>
          <span>Base fare</span>
          <strong>{formatNaira(totals.fare)}</strong>
        </article>
        <article>
          <span>Tips</span>
          <strong>{formatNaira(totals.tip)}</strong>
        </article>
      </section>

      <section className="detail-card">
        <h2>Completed trips</h2>
        {completedDeliveries.map((delivery) => (
          <div className="earning-line" key={delivery.id}>
            <span>{delivery.reference}</span>
            <strong>{formatNaira(delivery.fare + delivery.tip)}</strong>
          </div>
        ))}
      </section>
    </main>
  );
}
