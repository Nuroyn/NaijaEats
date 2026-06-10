import { useEffect } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useAddresses } from "../context/AddressContext";
import { useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getCustomerAuth } from "../services/auth";
import { formatNaira } from "../utils/currency";
import { statusLabel } from "./OrdersPage";

const paymentMethods = [
  {
    type: "Card",
    detail: "Visa ending in 4242",
  },
  {
    type: "Wallet",
    detail: "NaijaEats wallet balance: ₦12,000",
  },
];

const quickActions = [
  "Track active order",
  "Reorder favorite meal",
  "Add delivery address",
  "Manage notifications",
];

export function ProfilePage() {
  useDocumentTitle("Profile | NaijaEats");
  const auth = getCustomerAuth();
  const { addresses, loading: addressesLoading, loadAddresses } = useAddresses();
  const { orders, loadOrders } = useOrders();
  const displayName = auth?.fullName || "NaijaEats Customer";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    void loadOrders();
    void loadAddresses().catch(() => undefined);
  }, []);

  return (
    <main className="page-shell profile-page">
      <Header />

      <section className="profile-hero" aria-labelledby="profile-heading">
        <div>
          <p>Customer profile</p>
          <h1 id="profile-heading">Good afternoon, {displayName}.</h1>
          <span>Manage your orders, saved places, payment options, and account details.</span>
        </div>

        <Link className="profile-primary-action" to="/orders">
          View orders
        </Link>
      </section>

      <section className="profile-layout" aria-label="Profile dashboard">
        <aside className="profile-card profile-summary">
          <div className="profile-avatar" aria-hidden="true">
            {avatarInitial}
          </div>
          <h2>{displayName}</h2>
          <p>{auth?.email ?? "customer@naijaeats.com"}</p>
          <dl>
            <div>
              <dt>Phone</dt>
              <dd>{auth?.phoneNumber ?? "Not provided"}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>May 2026</dd>
            </div>
            <div>
              <dt>Default city</dt>
              <dd>Lagos</dd>
            </div>
          </dl>
          <button type="button">Edit profile</button>
        </aside>

        <div className="profile-main">
          <section className="profile-card" aria-labelledby="quick-actions-heading">
            <div className="profile-section-heading">
              <h2 id="quick-actions-heading">Quick actions</h2>
              <span>Common account tasks</span>
            </div>

            <div className="profile-action-grid">
              {quickActions.map((action) => (
                <button key={action} type="button">
                  {action}
                </button>
              ))}
            </div>
          </section>

          <section className="profile-card" aria-labelledby="orders-heading">
            <div className="profile-section-heading">
              <h2 id="orders-heading">Recent orders</h2>
              <Link to="/orders">See all</Link>
            </div>

            <div className="profile-list">
              {orders.slice(0, 2).map((order) => (
                <article key={order.id}>
                  <div>
                    <h3>{order.restaurant.name}</h3>
                    <p>{order.items.map((item) => item.item.name).join(", ")}</p>
                  </div>
                  <div>
                    <span className="profile-status">{statusLabel(order.status)}</span>
                    <strong>{formatNaira(order.subtotal + order.serviceFee)}</strong>
                    <Link to={`/orders/${order.id}`}>Track</Link>
                  </div>
                </article>
              ))}
              {!orders.length ? (
                <article>
                  <div>
                    <h3>No orders yet</h3>
                    <p>Your recent orders will appear here after checkout.</p>
                  </div>
                  <Link to="/restaurants">Browse restaurants</Link>
                </article>
              ) : null}
            </div>
          </section>

          <section className="profile-grid">
            <div className="profile-card" aria-labelledby="addresses-heading">
              <div className="profile-section-heading">
                <h2 id="addresses-heading">Saved addresses</h2>
                <Link to="/profile/addresses">Manage</Link>
              </div>

              <div className="profile-stack">
                {addressesLoading && !addresses.length ? (
                  <article>
                    <h3>Loading addresses</h3>
                    <p>Fetching saved delivery addresses.</p>
                  </article>
                ) : null}
                {addresses.slice(0, 2).map((savedAddress) => (
                  <article key={savedAddress.id}>
                    <h3>
                      {savedAddress.label}
                      {savedAddress.isDefault ? " (Default)" : ""}
                    </h3>
                    <p>{savedAddress.streetAddress}, {savedAddress.city}</p>
                    <span>{savedAddress.deliveryNote || "No delivery note"}</span>
                  </article>
                ))}
                {!addressesLoading && !addresses.length ? (
                  <article>
                    <h3>No saved addresses</h3>
                    <p>Add an address for delivery.</p>
                    <Link to="/profile/addresses">Add address</Link>
                  </article>
                ) : null}
              </div>
            </div>

            <div className="profile-card" aria-labelledby="payments-heading">
              <div className="profile-section-heading">
                <h2 id="payments-heading">Payments</h2>
                <button type="button">Manage</button>
              </div>

              <div className="profile-stack">
                {paymentMethods.map((paymentMethod) => (
                  <article key={paymentMethod.detail}>
                    <h3>{paymentMethod.type}</h3>
                    <p>{paymentMethod.detail}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      </section>

      <Footer />
    </main>
  );
}
