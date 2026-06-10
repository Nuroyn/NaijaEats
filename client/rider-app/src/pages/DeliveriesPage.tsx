import { useEffect, useMemo, useState } from "react";

import { DeliveryCard } from "../components/DeliveryCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { DeliveryOffer, DeliveryStatus } from "../models/delivery";
import { fetchDeliveries } from "../services/deliveries";

type Filter = "all" | DeliveryStatus;

export function DeliveriesPage() {
  useDocumentTitle("Deliveries | NaijaEats Rider");
  const [deliveries, setDeliveries] = useState<DeliveryOffer[]>([]);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    void fetchDeliveries().then(setDeliveries);
  }, []);

  const filteredDeliveries = useMemo(() => {
    return filter === "all" ? deliveries : deliveries.filter((delivery) => delivery.status === filter);
  }, [deliveries, filter]);

  return (
    <main className="screen">
      <section className="screen-header">
        <p>Deliveries</p>
        <h1>Jobs queue</h1>
      </section>

      <div className="filter-row">
        {(["all", "available", "accepted", "picked-up", "delivered"] as Filter[]).map((option) => (
          <button className={filter === option ? "is-selected" : ""} key={option} onClick={() => setFilter(option)} type="button">
            {filterLabel(option)}
          </button>
        ))}
      </div>

      <section className="section-stack" aria-label="Delivery jobs">
        {filteredDeliveries.map((delivery) => (
          <DeliveryCard delivery={delivery} key={delivery.id} />
        ))}
      </section>
    </main>
  );
}

function filterLabel(filter: Filter) {
  switch (filter) {
    case "all":
      return "All";
    case "available":
      return "Available";
    case "accepted":
      return "Accepted";
    case "picked-up":
      return "Picked up";
    case "delivered":
      return "Delivered";
  }
}
