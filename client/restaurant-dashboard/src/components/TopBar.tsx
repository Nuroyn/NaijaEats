import { useEffect, useState } from "react";

import { getRestaurantAuth } from "../services/auth";

type TopBarProps = {
  isAcceptingOrders: boolean;
  unreadAlertCount: number;
  onClearUnreadAlerts: () => void;
  onToggleOrders: () => void;
};

export function TopBar({ isAcceptingOrders, unreadAlertCount, onClearUnreadAlerts, onToggleOrders }: TopBarProps) {
  const [restaurantName, setRestaurantName] = useState(() => {
    return getRestaurantAuth()?.vendor.businessName ?? "Restaurant dashboard";
  });

  useEffect(() => {
    function syncRestaurantName() {
      setRestaurantName(getRestaurantAuth()?.vendor.businessName ?? "Restaurant dashboard");
    }

    window.addEventListener("naijaeats.restaurantAuthChanged", syncRestaurantName);
    return () => window.removeEventListener("naijaeats.restaurantAuthChanged", syncRestaurantName);
  }, []);

  return (
    <header className="dashboard-topbar">
      <div>
        <p>{restaurantName}</p>
        <strong>{isAcceptingOrders ? "Accepting orders" : "Orders paused"}</strong>
      </div>

      <div className="topbar-actions">
        <button
          className={`notification-badge-button${unreadAlertCount ? " has-alerts" : ""}`}
          type="button"
          onClick={onClearUnreadAlerts}
          aria-label={unreadAlertCount ? `${unreadAlertCount} unread order alerts` : "No unread order alerts"}
          title="Order alerts"
        >
          <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20">
            <path
              d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
            <path
              d="M13.73 21a2 2 0 0 1-3.46 0"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
          {unreadAlertCount ? <span>{unreadAlertCount}</span> : null}
        </button>

        <button className={isAcceptingOrders ? "pause-button" : "resume-button"} type="button" onClick={onToggleOrders}>
          {isAcceptingOrders ? "Pause orders" : "Resume orders"}
        </button>
      </div>
    </header>
  );
}
