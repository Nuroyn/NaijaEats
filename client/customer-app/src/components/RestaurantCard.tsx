import { Link } from "react-router-dom";

import type { RestaurantListing } from "../models/restaurant";

export function RestaurantCard({ restaurant }: { restaurant: RestaurantListing }) {
  return (
    <Link className="restaurant-card" to={`/restaurants/${restaurant.id}`}>
      {restaurant.image ? <img src={restaurant.image} alt="" /> : <span className="restaurant-card-placeholder" />}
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
  );
}
