import { Link } from "react-router-dom";

import type { DeliveryOffer } from "../models/delivery";
import { formatNaira } from "../utils/currency";

export function DeliveryCard({ delivery }: { delivery: DeliveryOffer }) {
  return (
    <Link className="delivery-card" to={`/deliveries/${delivery.id}`}>
      <div className="delivery-card-header">
        <div>
          <p>{delivery.reference}</p>
          <h2>{delivery.restaurant.name}</h2>
        </div>
        <span className={`status-pill status-${delivery.status}`}>{statusLabel(delivery.status)}</span>
      </div>

      <div className="route-line">
        <span aria-hidden="true" />
        <div>
          <strong>{delivery.restaurant.address}</strong>
          <small>{delivery.customer.address}</small>
        </div>
      </div>

      <dl>
        <div>
          <dt>Distance</dt>
          <dd>{delivery.distanceKm.toFixed(1)} km</dd>
        </div>
        <div>
          <dt>Fare</dt>
          <dd>{formatNaira(delivery.fare + delivery.tip)}</dd>
        </div>
        <div>
          <dt>Drop-off</dt>
          <dd>{delivery.dropoffEta}</dd>
        </div>
      </dl>
    </Link>
  );
}

export function statusLabel(status: DeliveryOffer["status"]) {
  switch (status) {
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
