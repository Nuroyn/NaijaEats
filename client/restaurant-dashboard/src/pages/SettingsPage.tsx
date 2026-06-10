import { FormEvent, useEffect, useState } from "react";

import { fetchRestaurantSettings, updateRestaurantSettings } from "../services/auth";
import {
  saveNotificationPreferences,
  type NotificationPreferences,
} from "../services/notifications";

type SettingsPageProps = {
  isAcceptingOrders: boolean;
  notificationPreferences: NotificationPreferences;
  onNotificationPreferencesChange: (preferences: NotificationPreferences) => void;
  onToggleOrders: () => void;
};

export function SettingsPage({
  isAcceptingOrders,
  notificationPreferences,
  onNotificationPreferencesChange,
  onToggleOrders,
}: SettingsPageProps) {
  const [settingsForm, setSettingsForm] = useState({
    estimatedDeliveryTime: "",
    deliveryPrepTime: "",
    openingHours: "",
    minimumOrderAmount: "",
    restaurantPhone: "",
    address: "",
    taxRate: "",
    serviceFee: "",
    autoAcceptOrders: false,
  });
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [browserPermission, setBrowserPermission] = useState(() => {
    return "Notification" in window ? window.Notification.permission : "unsupported";
  });

  useEffect(() => {
    let isMounted = true;

    fetchRestaurantSettings()
      .then((response) => {
        if (isMounted) {
          setSettingsForm({
            estimatedDeliveryTime: response.settings.estimatedDeliveryTime,
            deliveryPrepTime: response.settings.deliveryPrepTime,
            openingHours: response.settings.openingHours,
            minimumOrderAmount: response.settings.minimumOrderAmount,
            restaurantPhone: response.settings.restaurantPhone,
            address: response.settings.address,
            taxRate: response.settings.taxRate,
            serviceFee: response.settings.serviceFee,
            autoAcceptOrders: response.settings.autoAcceptOrders,
          });
          setSettingsError("");
        }
      })
      .catch((error) => {
        if (isMounted) {
          setSettingsError(error instanceof Error ? error.message : "Unable to load restaurant settings.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function updateSettingsField(key: keyof typeof settingsForm, value: string | boolean) {
    setSettingsForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      estimatedDeliveryTime: settingsForm.deliveryPrepTime.trim(),
      deliveryPrepTime: settingsForm.deliveryPrepTime.trim(),
      openingHours: settingsForm.openingHours.trim(),
      minimumOrderAmount: settingsForm.minimumOrderAmount.trim(),
      restaurantPhone: settingsForm.restaurantPhone.trim(),
      address: settingsForm.address.trim(),
      taxRate: settingsForm.taxRate.trim(),
      serviceFee: settingsForm.serviceFee.trim(),
      autoAcceptOrders: settingsForm.autoAcceptOrders,
    };

    if (!payload.deliveryPrepTime || !payload.openingHours || !payload.restaurantPhone || !payload.address) {
      setSettingsMessage("");
      setSettingsError("Fill in opening hours, delivery prep time, restaurant phone, and address.");
      return;
    }

    try {
      setSettingsError("");
      setSettingsMessage("Saving restaurant settings...");
      const response = await updateRestaurantSettings(payload);
      setSettingsForm({
        estimatedDeliveryTime: response.settings.estimatedDeliveryTime,
        deliveryPrepTime: response.settings.deliveryPrepTime,
        openingHours: response.settings.openingHours,
        minimumOrderAmount: response.settings.minimumOrderAmount,
        restaurantPhone: response.settings.restaurantPhone,
        address: response.settings.address,
        taxRate: response.settings.taxRate,
        serviceFee: response.settings.serviceFee,
        autoAcceptOrders: response.settings.autoAcceptOrders,
      });
      setSettingsMessage("Restaurant settings updated.");
    } catch (error) {
      setSettingsMessage("");
      setSettingsError(error instanceof Error ? error.message : "Unable to update restaurant settings.");
    }
  }

  function updateNotificationPreference(key: keyof NotificationPreferences, value: boolean) {
    const nextPreferences = {
      ...notificationPreferences,
      [key]: value,
    };

    saveNotificationPreferences(nextPreferences);
    onNotificationPreferencesChange(nextPreferences);
  }

  async function requestBrowserNotificationPermission() {
    if (!("Notification" in window)) {
      setBrowserPermission("unsupported");
      setSettingsError("This browser does not support notifications.");
      return;
    }

    const permission = await window.Notification.requestPermission();
    setBrowserPermission(permission);

    if (permission === "granted") {
      updateNotificationPreference("browserNotificationsEnabled", true);
      setSettingsError("");
      setSettingsMessage("Browser notifications enabled.");
    } else {
      updateNotificationPreference("browserNotificationsEnabled", false);
      setSettingsMessage("");
      setSettingsError("Browser notifications were not allowed.");
    }
  }

  return (
    <main className="dashboard-main">
      <div className="page-heading">
        <p>Settings</p>
        <h1>Restaurant controls</h1>
      </div>

      {settingsError ? <section className="alert-banner">{settingsError}</section> : null}
      {settingsMessage ? <section className="alert-banner new-order-alert">{settingsMessage}</section> : null}

      <section className="dashboard-panel settings-panel">
        <div>
          <h2>Order availability</h2>
          <p>Pause orders when the kitchen is overloaded, closed, or out of stock.</p>
        </div>
        <button className={isAcceptingOrders ? "pause-button" : "resume-button"} type="button" onClick={onToggleOrders}>
          {isAcceptingOrders ? "Pause orders" : "Resume orders"}
        </button>
      </section>

      <section className="dashboard-panel" aria-labelledby="restaurant-settings-heading">
        <div className="panel-heading">
          <div>
            <p>Restaurant</p>
            <h2 id="restaurant-settings-heading">Customer-facing settings</h2>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleSettingsSubmit}>
          <div className="settings-form-grid">
            <label htmlFor="settings-opening-hours">
              Opening hours
              <input
                id="settings-opening-hours"
                name="openingHours"
                onChange={(event) => updateSettingsField("openingHours", event.target.value)}
                placeholder="Mon-Sun, 9:00 AM - 9:00 PM"
                type="text"
                value={settingsForm.openingHours}
              />
            </label>

            <label htmlFor="settings-delivery-prep-time">
              Delivery prep time
              <input
                id="settings-delivery-prep-time"
                name="deliveryPrepTime"
                onChange={(event) => updateSettingsField("deliveryPrepTime", event.target.value)}
                placeholder="30-45 mins"
                type="text"
                value={settingsForm.deliveryPrepTime}
              />
            </label>

            <label htmlFor="settings-minimum-order">
              Minimum order amount
              <input
                id="settings-minimum-order"
                name="minimumOrderAmount"
                onChange={(event) => updateSettingsField("minimumOrderAmount", event.target.value)}
                placeholder="₦2,500"
                type="text"
                value={settingsForm.minimumOrderAmount}
              />
            </label>

            <label htmlFor="settings-restaurant-phone">
              Restaurant phone
              <input
                id="settings-restaurant-phone"
                name="restaurantPhone"
                onChange={(event) => updateSettingsField("restaurantPhone", event.target.value)}
                placeholder="+234 800 000 0000"
                type="tel"
                value={settingsForm.restaurantPhone}
              />
            </label>

            <label htmlFor="settings-tax-rate">
              Tax rate %
              <input
                id="settings-tax-rate"
                min="0"
                name="taxRate"
                onChange={(event) => updateSettingsField("taxRate", event.target.value)}
                placeholder="7.5"
                step="0.01"
                type="number"
                value={settingsForm.taxRate}
              />
            </label>

            <label htmlFor="settings-service-fee">
              Service fee
              <input
                id="settings-service-fee"
                name="serviceFee"
                onChange={(event) => updateSettingsField("serviceFee", event.target.value)}
                placeholder="₦300"
                type="text"
                value={settingsForm.serviceFee}
              />
            </label>
          </div>

          <label htmlFor="settings-address">
            Address
            <textarea
              id="settings-address"
              name="address"
              onChange={(event) => updateSettingsField("address", event.target.value)}
              placeholder="Restaurant pickup address"
              rows={3}
              value={settingsForm.address}
            />
          </label>

          <label className="settings-checkbox" htmlFor="settings-auto-accept">
            <input
              checked={settingsForm.autoAcceptOrders}
              id="settings-auto-accept"
              name="autoAcceptOrders"
              onChange={(event) => updateSettingsField("autoAcceptOrders", event.target.checked)}
              type="checkbox"
            />
            <span>
              <strong>Auto-accept orders</strong>
              <small>Automatically accept new customer orders when the restaurant is open.</small>
            </span>
          </label>

          <button type="submit">Save settings</button>
        </form>
      </section>

      <section className="dashboard-panel" aria-labelledby="notification-settings-heading">
        <div className="panel-heading">
          <div>
            <p>Notifications</p>
            <h2 id="notification-settings-heading">New order alerts</h2>
          </div>
          <span>{browserPermission}</span>
        </div>

        <div className="notification-settings-list">
          <label>
            <input
              checked={notificationPreferences.soundEnabled}
              onChange={(event) => updateNotificationPreference("soundEnabled", event.target.checked)}
              type="checkbox"
            />
            <span>
              <strong>Sound alerts</strong>
              <small>Play a short sound when a new order arrives.</small>
            </span>
          </label>

          <label>
            <input
              checked={notificationPreferences.toastEnabled}
              onChange={(event) => updateNotificationPreference("toastEnabled", event.target.checked)}
              type="checkbox"
            />
            <span>
              <strong>Popup alerts</strong>
              <small>Show an in-dashboard popup for each new order.</small>
            </span>
          </label>

          <label>
            <input
              checked={notificationPreferences.browserNotificationsEnabled}
              disabled={browserPermission !== "granted"}
              onChange={(event) => updateNotificationPreference("browserNotificationsEnabled", event.target.checked)}
              type="checkbox"
            />
            <span>
              <strong>Browser notifications</strong>
              <small>Use system notifications when this tab is in the background.</small>
            </span>
          </label>
        </div>

        <button className="notification-permission-button" type="button" onClick={requestBrowserNotificationPermission}>
          {browserPermission === "granted" ? "Permission granted" : "Allow browser notifications"}
        </button>
      </section>
    </main>
  );
}
