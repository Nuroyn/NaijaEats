import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useAddresses } from "../context/AddressContext";
import { useCart } from "../context/CartContext";
import { type CustomerOrder, type DeliveryOption, type PaymentOption, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

const serviceFeeRate = 0.05;

export function CheckoutPage() {
  useDocumentTitle("Checkout | NaijaEats");
  const { addresses, defaultAddress, loading: addressesLoading, error: addressesError, loadAddresses } = useAddresses();
  const { restaurant, items, itemCount, subtotal, clearCart } = useCart();
  const { createOrder } = useOrders();
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?.id ?? "");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>("standard");
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("card");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [formError, setFormError] = useState("");
  const [submittedOrder, setSubmittedOrder] = useState<CustomerOrder | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const serviceFee = Math.round(subtotal * serviceFeeRate);
  const payableNow = subtotal + serviceFee;
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId) ?? defaultAddress;

  useEffect(() => {
    void loadAddresses().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedAddressId || !addresses.some((address) => address.id === selectedAddressId)) {
      setSelectedAddressId(defaultAddress?.id ?? "");
    }
  }, [addresses, defaultAddress, selectedAddressId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!restaurant || !items.length) {
      setFormError("Your cart is empty. Add meals before checking out.");
      return;
    }

    if (!selectedAddress) {
      setFormError("Select or add a delivery address before placing your order.");
      return;
    }

    if (subtotal < parseNaira(restaurant.minimumOrder)) {
      setFormError(`This restaurant requires a minimum order of ${restaurant.minimumOrder}.`);
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const order = await createOrder({
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          estimatedDeliveryTime: restaurant.estimatedDeliveryTime,
        },
        items,
        address: selectedAddress,
        subtotal,
        serviceFee,
        deliveryOption,
        deliveryNote: deliveryNote.trim(),
        paymentOption,
      });
      setSubmittedOrder(order);
      clearCart();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to place your order.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedOrder) {
    return (
      <main className="page-shell checkout-page">
        <Header />
        <section className="checkout-confirmation" aria-labelledby="confirmation-heading">
          <span className="checkout-success-mark" aria-hidden="true">OK</span>
          <p>Order received</p>
          <h1 id="confirmation-heading">Your order has been placed.</h1>
          <span>
            {submittedOrder.restaurant.name} will receive your order shortly. Delivery price will be confirmed when a
            rider route is assigned.
          </span>
          <dl>
            <div>
              <dt>Reference</dt>
              <dd>{submittedOrder.reference}</dd>
            </div>
            <div>
              <dt>Deliver to</dt>
              <dd>{submittedOrder.address.label}</dd>
            </div>
            <div>
              <dt>Items</dt>
              <dd>{submittedOrder.items.reduce((count, item) => count + item.quantity, 0)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{deliveryLabel(submittedOrder.deliveryOption)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>{paymentLabel(submittedOrder.paymentOption)}</dd>
            </div>
            <div>
              <dt>Payable before delivery</dt>
              <dd>{formatNaira(submittedOrder.subtotal + submittedOrder.serviceFee)}</dd>
            </div>
          </dl>
          {submittedOrder.deliveryNote ? <small className="checkout-confirmation-note">Note: {submittedOrder.deliveryNote}</small> : null}
          <div className="checkout-confirmation-actions">
            <Link className="profile-primary-action" to={`/orders/${submittedOrder.id}`}>
              Track order
            </Link>
            <Link className="checkout-secondary-action" to="/restaurants">
              Order more food
            </Link>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  if (!restaurant || !items.length) {
    return (
      <main className="page-shell checkout-page">
        <Header />
        <section className="cart-empty-page" aria-labelledby="checkout-heading">
          <p>Checkout</p>
          <h1 id="checkout-heading">There is nothing to check out.</h1>
          <span>Add meals to your cart before choosing delivery and payment details.</span>
          <Link className="profile-primary-action" to="/restaurants">
            Browse restaurants
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="page-shell checkout-page">
      <Header />
      <section className="checkout-heading" aria-labelledby="checkout-heading">
        <div>
          <p>Checkout</p>
          <h1 id="checkout-heading">Review and place your order</h1>
          <span>{restaurant.name} - {itemCount} items</span>
        </div>
        <Link className="checkout-secondary-action" to="/cart">
          Back to cart
        </Link>
      </section>

      <form className="checkout-layout" onSubmit={handleSubmit}>
        <div className="checkout-sections">
          <section className="checkout-card" aria-labelledby="delivery-address-heading">
            <div className="profile-section-heading">
              <h2 id="delivery-address-heading">Delivery address</h2>
              <Link to="/profile/addresses">Manage addresses</Link>
            </div>
            {addressesLoading && !addresses.length ? (
              <div className="checkout-missing-address">
                <p>Loading your saved delivery addresses.</p>
              </div>
            ) : addressesError && !addresses.length ? (
              <div className="checkout-missing-address">
                <p>{addressesError}</p>
                <button type="button" onClick={() => void loadAddresses().catch(() => undefined)}>Try again</button>
              </div>
            ) : addresses.length ? (
              <div className="checkout-options">
                {addresses.map((address) => (
                  <label className="checkout-option-card" key={address.id}>
                    <input
                      checked={selectedAddressId === address.id}
                      name="deliveryAddress"
                      onChange={() => setSelectedAddressId(address.id)}
                      type="radio"
                    />
                    <span>
                      <strong>
                        {address.label}
                        {address.isDefault ? " - Default" : ""}
                      </strong>
                      <small>{address.streetAddress}, {address.city}</small>
                      {address.deliveryNote ? <small>{address.deliveryNote}</small> : null}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="checkout-missing-address">
                <p>You have no saved delivery address.</p>
                <Link to="/profile/addresses">Add an address</Link>
              </div>
            )}
          </section>

          <section className="checkout-card" aria-labelledby="delivery-option-heading">
            <h2 id="delivery-option-heading">Delivery</h2>
            <div className="checkout-options">
              <label className="checkout-option-card">
                <input
                  checked={deliveryOption === "standard"}
                  name="deliveryOption"
                  onChange={() => setDeliveryOption("standard")}
                  type="radio"
                />
                <span>
                  <strong>Standard delivery</strong>
                  <small>Rider fee calculated from distance after assignment</small>
                </span>
              </label>
              <label className="checkout-option-card">
                <input
                  checked={deliveryOption === "priority"}
                  name="deliveryOption"
                  onChange={() => setDeliveryOption("priority")}
                  type="radio"
                />
                <span>
                  <strong>Priority delivery</strong>
                  <small>Request the fastest available rider; pricing confirmed later</small>
                </span>
              </label>
            </div>
            <label className="checkout-note" htmlFor="checkout-delivery-note">
              Add a note for this order
              <textarea
                id="checkout-delivery-note"
                onChange={(event) => setDeliveryNote(event.target.value)}
                placeholder="Landmark, call instructions, or dietary requests"
                rows={3}
                value={deliveryNote}
              />
            </label>
          </section>

          <section className="checkout-card" aria-labelledby="payment-heading">
            <h2 id="payment-heading">Payment method</h2>
            <div className="checkout-options checkout-payment-options">
              {(["card", "transfer", "cash"] as PaymentOption[]).map((option) => (
                <label className="checkout-option-card" key={option}>
                  <input
                    checked={paymentOption === option}
                    name="paymentOption"
                    onChange={() => setPaymentOption(option)}
                    type="radio"
                  />
                  <span>
                    <strong>{paymentLabel(option)}</strong>
                    <small>{paymentDescription(option)}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="checkout-summary" aria-label="Payment summary">
          <h2>Order summary</h2>
          <div className="checkout-summary-items">
            {items.map((cartItem) => (
              <div key={cartItem.item.id}>
                <span>{cartItem.quantity} x {cartItem.item.name}</span>
                <strong>{cartItem.item.price}</strong>
              </div>
            ))}
          </div>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatNaira(subtotal)}</dd>
            </div>
            <div>
              <dt>Service fee</dt>
              <dd>{formatNaira(serviceFee)}</dd>
            </div>
            <div>
              <dt>Delivery fee</dt>
              <dd>Calculated later</dd>
            </div>
            <div className="checkout-total">
              <dt>Payable now</dt>
              <dd>{formatNaira(payableNow)}</dd>
            </div>
          </dl>
          {formError ? <p className="auth-message auth-error">{formError}</p> : null}
          <button className="checkout-submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Placing order..." : "Place order"}
          </button>
          <small>Delivery charge is added after rider distance calculation.</small>
        </aside>
      </form>
      <Footer />
    </main>
  );
}

function paymentLabel(paymentOption: PaymentOption) {
  switch (paymentOption) {
    case "card":
      return "Pay with card";
    case "transfer":
      return "Bank transfer";
    case "cash":
      return "Pay on delivery";
  }
}

function paymentDescription(paymentOption: PaymentOption) {
  switch (paymentOption) {
    case "card":
      return "Secure card payment at confirmation";
    case "transfer":
      return "Transfer instructions shown after order";
    case "cash":
      return "Pay the rider when your order arrives";
  }
}

function deliveryLabel(deliveryOption: DeliveryOption) {
  return deliveryOption === "priority" ? "Priority delivery" : "Standard delivery";
}

function parseNaira(value: string) {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}
