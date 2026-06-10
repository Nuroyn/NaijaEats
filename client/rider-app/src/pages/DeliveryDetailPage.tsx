import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { statusLabel } from "../components/DeliveryCard";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { DeliveryOffer, DeliveryStatus } from "../models/delivery";
import { fetchDelivery, updateDeliveryStatus } from "../services/deliveries";
import { formatNaira } from "../utils/currency";

const nextStatuses: Partial<Record<DeliveryStatus, { label: string; status: DeliveryStatus }>> = {
  available: { label: "Accept job", status: "accepted" },
  accepted: { label: "Mark picked up", status: "picked-up" },
  "picked-up": { label: "Mark delivered", status: "delivered" },
};

export function DeliveryDetailPage() {
  const { deliveryId = "" } = useParams();
  const [delivery, setDelivery] = useState<DeliveryOffer | null>(null);
  const [error, setError] = useState("");

  useDocumentTitle(delivery ? `${delivery.reference} | NaijaEats Rider` : "Delivery | NaijaEats Rider");

  useEffect(() => {
    void fetchDelivery(deliveryId).then((loadedDelivery) => {
      setDelivery(loadedDelivery);
      setError(loadedDelivery ? "" : "Delivery not found.");
    });
  }, [deliveryId]);

  async function advanceStatus() {
    if (!delivery) {
      return;
    }

    const nextStatus = nextStatuses[delivery.status]?.status;

    if (!nextStatus) {
      return;
    }

    setDelivery(await updateDeliveryStatus(delivery.id, nextStatus));
  }

  if (!delivery) {
    return (
      <main className="screen">
        <section className="empty-panel">
          <h1>Delivery unavailable</h1>
          <p>{error || "Loading delivery details."}</p>
          <Link className="primary-action" to="/deliveries">Back to jobs</Link>
        </section>
      </main>
    );
  }

  const nextAction = nextStatuses[delivery.status];

  return (
    <main className="screen delivery-detail-screen">
      <section className="detail-hero">
        <Link to="/deliveries">Back</Link>
        <div>
          <p>{delivery.reference}</p>
          <h1>{statusLabel(delivery.status)}</h1>
          <span>{formatNaira(delivery.fare + delivery.tip)} · {delivery.distanceKm.toFixed(1)} km</span>
        </div>
      </section>

      <section className="route-card">
        <article>
          <span aria-hidden="true" />
          <div>
            <p>{delivery.restaurant.label}</p>
            <h2>{delivery.restaurant.name}</h2>
            <strong>{delivery.restaurant.address}</strong>
            <small>{delivery.restaurant.note}</small>
          </div>
        </article>
        <article>
          <span aria-hidden="true" />
          <div>
            <p>{delivery.customer.label}</p>
            <h2>{delivery.customer.name}</h2>
            <strong>{delivery.customer.address}</strong>
            <small>{delivery.customer.note}</small>
          </div>
        </article>
      </section>

      <section className="detail-card">
        <h2>Order</h2>
        {delivery.items.map((item) => (
          <div className="line-item" key={item}>
            <span>{item}</span>
          </div>
        ))}
      </section>

      <section className="detail-card">
        <h2>Contact</h2>
        <a href={`tel:${delivery.customer.phone}`}>{delivery.customer.phone}</a>
      </section>

      {nextAction ? (
        <button className="sticky-action" onClick={advanceStatus} type="button">
          {nextAction.label}
        </button>
      ) : null}
    </main>
  );
}
