import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { type AddressInput, type CustomerAddress, useAddresses } from "../context/AddressContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const emptyForm: AddressInput = {
  label: "",
  streetAddress: "",
  city: "",
  deliveryNote: "",
  isDefault: false,
};

export function AddressesPage() {
  useDocumentTitle("Saved addresses | NaijaEats");
  const { addresses, loading, error, loadAddresses, addAddress, updateAddress, removeAddress, setDefaultAddress } = useAddresses();
  const [form, setForm] = useState<AddressInput>(emptyForm);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  useEffect(() => {
    void loadAddresses().catch(() => undefined);
  }, []);

  function updateField<Key extends keyof AddressInput>(key: Key, value: AddressInput[Key]) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const address = {
      ...form,
      label: form.label.trim(),
      streetAddress: form.streetAddress.trim(),
      city: form.city.trim(),
      deliveryNote: form.deliveryNote.trim(),
    };

    if (!address.label || !address.streetAddress || !address.city) {
      setFormNotice("");
      setFormError("Enter a label, street address, and city.");
      return;
    }

    try {
      if (editingAddressId) {
        await updateAddress(editingAddressId, address);
        setFormNotice("Delivery address updated.");
      } else {
        await addAddress(address);
        setFormNotice("Delivery address saved.");
      }

      setFormError("");
      setEditingAddressId(null);
      setForm(emptyForm);
    } catch (saveError) {
      setFormNotice("");
      setFormError(saveError instanceof Error ? saveError.message : "Unable to save address.");
    }
  }

  function beginEdit(address: CustomerAddress) {
    setEditingAddressId(address.id);
    setForm({
      label: address.label,
      streetAddress: address.streetAddress,
      city: address.city,
      deliveryNote: address.deliveryNote,
      isDefault: address.isDefault,
    });
    setFormError("");
    setFormNotice("");
  }

  function cancelEdit() {
    setEditingAddressId(null);
    setForm(emptyForm);
    setFormError("");
  }

  async function handleRemove(address: CustomerAddress) {
    try {
      await removeAddress(address.id);

      if (editingAddressId === address.id) {
        cancelEdit();
      }

      setFormError("");
      setFormNotice(`${address.label} address removed.`);
    } catch (removeError) {
      setFormNotice("");
      setFormError(removeError instanceof Error ? removeError.message : "Unable to remove address.");
    }
  }

  async function handleSetDefault(addressId: string) {
    try {
      await setDefaultAddress(addressId);
      setFormError("");
      setFormNotice("Default delivery address updated.");
    } catch (defaultError) {
      setFormNotice("");
      setFormError(defaultError instanceof Error ? defaultError.message : "Unable to update default address.");
    }
  }

  return (
    <main className="page-shell profile-page addresses-page">
      <Header />

      <section className="profile-hero" aria-labelledby="addresses-heading">
        <div>
          <p>Delivery addresses</p>
          <h1 id="addresses-heading">Saved addresses</h1>
          <span>Choose where orders should arrive and keep delivery instructions ready.</span>
        </div>
        <Link className="profile-primary-action" to="/profile">
          Back to profile
        </Link>
      </section>

      <section className="addresses-layout" aria-label="Manage saved delivery addresses">
        <div className="addresses-list">
          <div className="profile-section-heading">
            <h2>Your addresses</h2>
            <span>{addresses.length} saved</span>
          </div>

          {loading && !addresses.length ? (
            <div className="address-empty">
              <h3>Loading addresses</h3>
              <p>Fetching your saved delivery addresses.</p>
            </div>
          ) : error && !addresses.length ? (
            <div className="address-empty">
              <h3>Unable to load addresses</h3>
              <p>{error}</p>
              <button type="button" onClick={() => void loadAddresses().catch(() => undefined)}>Try again</button>
            </div>
          ) : addresses.length ? (
            addresses.map((address) => (
              <article className="address-card" key={address.id}>
                <div className="address-card-title">
                  <h3>{address.label}</h3>
                  {address.isDefault ? <span>Default</span> : null}
                </div>
                <p>{address.streetAddress}, {address.city}</p>
                {address.deliveryNote ? <small>{address.deliveryNote}</small> : null}
                <div className="address-actions">
                  {!address.isDefault ? (
                    <button className="address-text-action" disabled={loading} type="button" onClick={() => void handleSetDefault(address.id)}>
                      Set as default
                    </button>
                  ) : null}
                  <button className="address-text-action" disabled={loading} type="button" onClick={() => beginEdit(address)}>
                    Edit
                  </button>
                  <button className="address-remove-action" disabled={loading} type="button" onClick={() => void handleRemove(address)}>
                    Remove
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="address-empty">
              <h3>No saved addresses</h3>
              <p>Add a delivery address to make checkout faster.</p>
            </div>
          )}
        </div>

        <aside className="address-form-card" aria-label={editingAddressId ? "Edit address" : "Add address"}>
          <h2>{editingAddressId ? "Edit address" : "Add a new address"}</h2>
          <form className="address-form" onSubmit={handleSubmit}>
            <label htmlFor="address-label">
              Label
              <input
                id="address-label"
                onChange={(event) => updateField("label", event.target.value)}
                placeholder="Home or Work"
                value={form.label}
              />
            </label>
            <label htmlFor="street-address">
              Street address
              <input
                id="street-address"
                onChange={(event) => updateField("streetAddress", event.target.value)}
                placeholder="House number and street"
                value={form.streetAddress}
              />
            </label>
            <label htmlFor="address-city">
              City
              <input
                id="address-city"
                onChange={(event) => updateField("city", event.target.value)}
                placeholder="Lagos"
                value={form.city}
              />
            </label>
            <label htmlFor="delivery-note">
              Delivery note
              <textarea
                id="delivery-note"
                onChange={(event) => updateField("deliveryNote", event.target.value)}
                placeholder="Gate, landmark, or arrival instructions"
                rows={3}
                value={form.deliveryNote}
              />
            </label>
            <label className="address-default-check" htmlFor="default-address">
              <input
                checked={form.isDefault}
                id="default-address"
                onChange={(event) => updateField("isDefault", event.target.checked)}
                type="checkbox"
              />
              <span>Use as my default delivery address</span>
            </label>
            {formError ? <p className="auth-message auth-error">{formError}</p> : null}
            {formNotice ? <p className="auth-message auth-success">{formNotice}</p> : null}
            <div className="address-form-actions">
              <button disabled={loading} type="submit">
                {loading ? "Saving..." : editingAddressId ? "Save changes" : "Save address"}
              </button>
              {editingAddressId ? (
                <button className="address-cancel-action" disabled={loading} type="button" onClick={cancelEdit}>
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </aside>
      </section>
      <Footer />
    </main>
  );
}
