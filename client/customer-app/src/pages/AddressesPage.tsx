import { type FormEvent, useEffect, useState } from "react";

import { useAddresses } from "../context/AddressContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function AddressesPage() {
  useDocumentTitle("Addresses | NaijaEats");
  const { addresses, loading, error, loadAddresses, addAddress, removeAddress, setDefaultAddress } = useAddresses();
  const [label, setLabel] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("Lagos");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    void loadAddresses().catch(() => undefined);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!label.trim() || !streetAddress.trim() || !city.trim()) {
      setFormError("Enter a label, street address, and city.");
      return;
    }

    setFormError("");
    await addAddress({
      label: label.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      deliveryNote: deliveryNote.trim(),
      isDefault: !addresses.length,
    });
    setLabel("");
    setStreetAddress("");
    setDeliveryNote("");
  }

  return (
    <main className="screen">
      <section className="screen-header compact">
        <p>Delivery</p>
        <h1>Saved addresses</h1>
      </section>

      <section className="settings-list address-list">
        {loading && !addresses.length ? <p>Loading addresses...</p> : null}
        {error ? <p className="form-error">{error}</p> : null}
        {addresses.map((address) => (
          <article className="address-card" key={address.id}>
            <div>
              <h2>{address.label}{address.isDefault ? " · Default" : ""}</h2>
              <p>{address.streetAddress}, {address.city}</p>
              {address.deliveryNote ? <span>{address.deliveryNote}</span> : null}
            </div>
            <div>
              {!address.isDefault ? <button onClick={() => void setDefaultAddress(address.id)} type="button">Default</button> : null}
              <button onClick={() => void removeAddress(address.id)} type="button">Remove</button>
            </div>
          </article>
        ))}
      </section>

      <form className="auth-form address-form" onSubmit={handleSubmit}>
        <h2>Add address</h2>
        <label>
          Label
          <input onChange={(event) => setLabel(event.target.value)} placeholder="Home" type="text" value={label} />
        </label>
        <label>
          Street address
          <input onChange={(event) => setStreetAddress(event.target.value)} type="text" value={streetAddress} />
        </label>
        <label>
          City
          <input onChange={(event) => setCity(event.target.value)} type="text" value={city} />
        </label>
        <label>
          Delivery note
          <textarea onChange={(event) => setDeliveryNote(event.target.value)} rows={3} value={deliveryNote} />
        </label>
        {formError ? <p className="form-error">{formError}</p> : null}
        <button className="primary-action" disabled={loading} type="submit">Save address</button>
      </form>
    </main>
  );
}
