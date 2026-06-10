import { type FormEvent, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAddresses } from "../context/AddressContext";
import { useCart } from "../context/CartContext";
import { type DeliveryOption, type PaymentOption, useOrders } from "../context/OrderContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatNaira } from "../utils/currency";

export function CheckoutPage() {
  useDocumentTitle("Checkout | NaijaEats");
  const { restaurant, items, subtotal, clearCart } = useCart();
  const { addresses, defaultAddress, loading: addressesLoading, error: addressesError, loadAddresses } = useAddresses();
  const { createOrder } = useOrders();
  const navigate = useNavigate();
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?.id ?? "");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>("standard");
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("card");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const serviceFee = Math.round(subtotal * 0.05);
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
      setFormError("Your cart is empty.");
      return;
    }

    if (!selectedAddress) {
      setFormError("Add or select a delivery address.");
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
        deliveryNote: deliveryNote.trim(),
        deliveryOption,
        paymentOption,
      });
      clearCart();
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (submitError) {
      setFormError(submitError instanceof Error ? submitError.message : "Unable to place your order.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!restaurant || !items.length) {
    return <Navigate replace to="/cart" />;
  }

  return (
    <main className="screen checkout-screen">
      <section className="screen-header compact">
        <p>Checkout</p>
        <h1>Review your order</h1>
        <span>{restaurant.name}</span>
      </section>

      <form className="checkout-form" onSubmit={handleSubmit}>
        <section className="checkout-card">
          <div className="section-heading">
            <h2>Delivery</h2>
            <Link to="/addresses">Manage</Link>
          </div>
          {addressesLoading && !addresses.length ? <p>Loading addresses...</p> : null}
          {addressesError && !addresses.length ? <p className="form-error">{addressesError}</p> : null}
          {addresses.length ? (
            <div className="address-options">
              {addresses.map((address) => (
                <label className="radio-card" key={address.id}>
                  <input
                    checked={selectedAddressId === address.id}
                    name="address"
                    onChange={() => setSelectedAddressId(address.id)}
                    type="radio"
                  />
                  <span>
                    <strong>{address.label}{address.isDefault ? " · Default" : ""}</strong>
                    <small>{address.streetAddress}, {address.city}</small>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <Link className="secondary-action" to="/addresses">Add delivery address</Link>
          )}
          <label>
            Delivery note
            <textarea onChange={(event) => setDeliveryNote(event.target.value)} placeholder="Landmark or rider instructions" rows={3} value={deliveryNote} />
          </label>
        </section>

        <section className="checkout-card">
          <h2>Delivery speed</h2>
          <label className="radio-row">
            <input checked={deliveryOption === "standard"} name="deliveryOption" onChange={() => setDeliveryOption("standard")} type="radio" />
            Standard delivery
          </label>
          <label className="radio-row">
            <input checked={deliveryOption === "priority"} name="deliveryOption" onChange={() => setDeliveryOption("priority")} type="radio" />
            Priority delivery
          </label>
        </section>

        <section className="checkout-card">
          <h2>Payment</h2>
          {(["card", "transfer", "cash"] as PaymentOption[]).map((option) => (
            <label className="radio-row" key={option}>
              <input checked={paymentOption === option} name="payment" onChange={() => setPaymentOption(option)} type="radio" />
              {paymentLabel(option)}
            </label>
          ))}
        </section>

        <section className="checkout-card">
          <h2>Summary</h2>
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
            <div className="total-row">
              <dt>Payable now</dt>
              <dd>{formatNaira(subtotal + serviceFee)}</dd>
            </div>
          </dl>
          {formError ? <p className="form-error">{formError}</p> : null}
          <button className="primary-action" disabled={isSubmitting || !selectedAddress} type="submit">
            {isSubmitting ? "Placing order..." : "Place order"}
          </button>
          <Link className="secondary-action" to="/cart">Back to cart</Link>
        </section>
      </form>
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
