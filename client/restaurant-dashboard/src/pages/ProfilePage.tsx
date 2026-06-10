import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  downloadRestaurantOrderReport,
  fetchRestaurantOrderHistory,
  fetchSettlementAccount,
  fetchRestaurantEarnings,
  fetchRestaurantProfile,
  fetchVerificationStatus,
  getRestaurantAuth,
  requestRestaurantPasswordResetLink,
  signOutRestaurant,
  type RestaurantAuthResponse,
  type RestaurantEarnings,
  type RestaurantOrderHistoryItem,
  type SettlementAccount,
  type VerificationItem,
  updateRestaurantProfile,
  updateSettlementAccount,
  uploadVerificationDocument,
} from "../services/auth";

function formatNaira(value: number) {
  return `₦${value.toLocaleString("en-NG", {
    maximumFractionDigits: 0,
  })}`;
}

function formatOrderCount(count: number, label: string) {
  return `${count} ${count === 1 ? "order" : "orders"} ${label}`;
}

function formatOrderDate(value: string) {
  const orderDate = new Date(value);

  if (Number.isNaN(orderDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(orderDate);
}

export function ProfilePage() {
  useDocumentTitle("Owner profile | NaijaEats");

  const navigate = useNavigate();
  const [auth, setAuth] = useState<RestaurantAuthResponse | null>(() => getRestaurantAuth());
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileForm, setProfileForm] = useState({
    restaurantName: "",
    address: "",
  });
  const [earnings, setEarnings] = useState<RestaurantEarnings | null>(null);
  const [settlementAccount, setSettlementAccount] = useState<SettlementAccount | null>(null);
  const [isEditingSettlement, setIsEditingSettlement] = useState(false);
  const [settlementForm, setSettlementForm] = useState<SettlementAccount>({
    bankName: "",
    accountNumber: "",
    accountName: "",
    payoutSchedule: "Weekly Friday",
  });
  const [verificationItems, setVerificationItems] = useState<VerificationItem[]>([]);
  const [uploadingVerificationKey, setUploadingVerificationKey] = useState("");
  const [orderHistory, setOrderHistory] = useState<RestaurantOrderHistoryItem[]>([]);

  useEffect(() => {
    function syncProfileFromAuthStorage() {
      setAuth(getRestaurantAuth());
    }

    window.addEventListener("naijaeats.restaurantAuthChanged", syncProfileFromAuthStorage);

    return () => window.removeEventListener("naijaeats.restaurantAuthChanged", syncProfileFromAuthStorage);
  }, []);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      fetchRestaurantProfile(),
      fetchRestaurantEarnings(),
      fetchSettlementAccount(),
      fetchVerificationStatus(),
      fetchRestaurantOrderHistory(),
    ])
      .then(([profile, restaurantEarnings, settlementResponse, verificationResponse, orderResponse]) => {
        if (isMounted) {
          setAuth(profile);
          setEarnings(restaurantEarnings);
          setSettlementAccount(settlementResponse.settlementAccount);
          setVerificationItems(verificationResponse.verifications);
          setOrderHistory(orderResponse.orders);
          setProfileForm({
            restaurantName: profile.vendor.businessName,
            address: profile.vendor.address,
          });
          setSettlementForm(
            settlementResponse.settlementAccount ?? {
              bankName: "",
              accountNumber: "",
              accountName: "",
              payoutSchedule: "Weekly Friday",
            },
          );
          setProfileError("");
        }
      })
      .catch((error) => {
        if (isMounted) {
          setProfileError(error instanceof Error ? error.message : "Unable to load profile from the database.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const ownerInitials = useMemo(() => {
    const fullName = auth?.user.fullName ?? "Restaurant Owner";
    return fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [auth?.user.fullName]);

  const ownerDetails = [
    { label: "Owner name", value: auth?.user.fullName ?? "Loading..." },
    { label: "Email", value: auth?.user.email ?? "Loading..." },
    { label: "Phone", value: auth?.user.phoneNumber ?? "Loading..." },
    { label: "Role", value: "Restaurant owner" },
  ];

  const restaurantDetails = [
    { label: "Restaurant", value: auth?.vendor.businessName ?? "Loading..." },
    { label: "Address", value: auth?.vendor.address ?? "Loading..." },
    { label: "Status", value: auth?.vendor.isActive ? "Accepting orders" : "Orders paused" },
    { label: "Vendor ID", value: auth?.vendor.id ?? "Loading..." },
  ];

  const moneySummary = [
    {
      label: "Available balance",
      value: formatNaira(earnings?.availableBalance ?? 0),
      detail: "Completed paid deliveries",
    },
    {
      label: "Today sales",
      value: formatNaira(earnings?.todaySales ?? 0),
      detail: formatOrderCount(earnings?.todayOrders ?? 0, "today"),
    },
    {
      label: "This week",
      value: formatNaira(earnings?.weekSales ?? 0),
      detail: formatOrderCount(earnings?.weekOrders ?? 0, "this week"),
    },
  ];

  function startEditingProfile() {
    setProfileForm({
      restaurantName: auth?.vendor.businessName ?? "",
      address: auth?.vendor.address ?? "",
    });
    setProfileError("");
    setProfileMessage("");
    setIsEditingProfile(true);
  }

  function updateProfileField(key: keyof typeof profileForm, value: string) {
    setProfileForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  function startEditingSettlement() {
    setSettlementForm(
      settlementAccount ?? {
        bankName: "",
        accountNumber: "",
        accountName: "",
        payoutSchedule: "Weekly Friday",
      },
    );
    setProfileError("");
    setProfileMessage("");
    setIsEditingSettlement(true);
  }

  function updateSettlementField(key: keyof SettlementAccount, value: string) {
    setSettlementForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      restaurantName: profileForm.restaurantName.trim(),
      address: profileForm.address.trim(),
    };

    if (!payload.restaurantName || !payload.address) {
      setProfileMessage("");
      setProfileError("Fill in restaurant name and address.");
      return;
    }

    try {
      setProfileError("");
      setProfileMessage("Saving profile...");
      const updatedProfile = await updateRestaurantProfile(payload);
      setAuth(updatedProfile);
      setIsEditingProfile(false);
      setProfileMessage("Profile updated successfully.");
    } catch (error) {
      setProfileMessage("");
      setProfileError(error instanceof Error ? error.message : "Unable to update profile.");
    }
  }

  async function handleSettlementSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      bankName: settlementForm.bankName.trim(),
      accountNumber: settlementForm.accountNumber.trim(),
      accountName: settlementForm.accountName.trim(),
      payoutSchedule: settlementForm.payoutSchedule.trim() || "Weekly Friday",
    };

    if (!payload.bankName || !payload.accountNumber || !payload.accountName) {
      setProfileMessage("");
      setProfileError("Fill in bank name, account number, and account name.");
      return;
    }

    try {
      setProfileError("");
      setProfileMessage("Saving settlement account...");
      const response = await updateSettlementAccount(payload);
      const verificationResponse = await fetchVerificationStatus();
      setSettlementAccount(response.settlementAccount);
      setSettlementForm(response.settlementAccount);
      setVerificationItems(verificationResponse.verifications);
      setIsEditingSettlement(false);
      setProfileMessage("Settlement account updated successfully.");
    } catch (error) {
      setProfileMessage("");
      setProfileError(error instanceof Error ? error.message : "Unable to update settlement account.");
    }
  }

  async function handleVerificationUpload(itemKey: string, file: File | null) {
    if (!file) {
      return;
    }

    try {
      setProfileError("");
      setProfileMessage(`Uploading ${file.name}...`);
      setUploadingVerificationKey(itemKey);
      const response = await uploadVerificationDocument(itemKey, file);

      setVerificationItems((currentItems) =>
        currentItems.map((item) => (item.key === response.verification.key ? response.verification : item)),
      );
      setProfileMessage("Document uploaded. NaijaEats admin will review it.");
    } catch (error) {
      setProfileMessage("");
      setProfileError(error instanceof Error ? error.message : "Unable to upload document.");
    } finally {
      setUploadingVerificationKey("");
    }
  }

  async function handleDownloadReport() {
    try {
      setProfileError("");
      setProfileMessage("Preparing order report...");
      const reportBlob = await downloadRestaurantOrderReport();
      const reportUrl = URL.createObjectURL(reportBlob);
      const reportLink = document.createElement("a");

      reportLink.href = reportUrl;
      reportLink.download = "naijaeats-order-history.csv";
      document.body.appendChild(reportLink);
      reportLink.click();
      reportLink.remove();
      URL.revokeObjectURL(reportUrl);
      setProfileMessage("Order report downloaded.");
    } catch (error) {
      setProfileMessage("");
      setProfileError(error instanceof Error ? error.message : "Unable to download order report.");
    }
  }

  async function handleSendPasswordResetLink() {
    try {
      setProfileError("");
      setProfileMessage("Sending password reset link...");
      await requestRestaurantPasswordResetLink();
      setProfileMessage("Password reset link has been sent to your mail.");
    } catch (error) {
      setProfileMessage("");
      setProfileError(error instanceof Error ? error.message : "Unable to send password reset link.");
    }
  }

  function handleSignOut() {
    signOutRestaurant();
    navigate("/login", { replace: true });
  }

  function viewPayouts() {
    document.getElementById("payout-details")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <main className="dashboard-main">
      <section className="profile-header" aria-labelledby="profile-heading">
        <div className="owner-avatar" aria-hidden="true">
          {ownerInitials || "RO"}
        </div>
        <div>
          <p>Restaurant owner</p>
          <h1 id="profile-heading">{auth?.user.fullName ?? "Loading profile..."}</h1>
          <span>
            {auth?.vendor.businessName ?? "Restaurant"} · {auth?.vendor.address ?? "Address loading"}
          </span>
        </div>
        <button type="button" onClick={startEditingProfile}>
          Edit profile
        </button>
      </section>

      {profileError ? <section className="alert-banner">{profileError}</section> : null}
      {profileMessage ? <section className="alert-banner new-order-alert">{profileMessage}</section> : null}

      {isEditingProfile ? (
        <section className="dashboard-panel" aria-labelledby="edit-profile-heading">
          <form className="profile-edit-form" onSubmit={handleProfileSubmit}>
            <div className="panel-heading">
              <div>
                <p>Edit profile</p>
                <h2 id="edit-profile-heading">Restaurant and owner details</h2>
              </div>
              <button type="button" onClick={() => setIsEditingProfile(false)}>
                Cancel
              </button>
            </div>

            <div className="profile-edit-grid">
              <label htmlFor="profile-owner-name">
                Owner name
                <input
                  disabled
                  id="profile-owner-name"
                  name="ownerName"
                  type="text"
                  value={auth?.user.fullName ?? ""}
                />
              </label>

              <label htmlFor="profile-email">
                Email address
                <input
                  disabled
                  id="profile-email"
                  name="email"
                  type="email"
                  value={auth?.user.email ?? ""}
                />
              </label>

              <label htmlFor="profile-phone">
                Phone number
                <input
                  disabled
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  value={auth?.user.phoneNumber ?? ""}
                />
              </label>

              <label htmlFor="profile-restaurant-name">
                Restaurant name
                <input
                  id="profile-restaurant-name"
                  name="restaurantName"
                  onChange={(event) => updateProfileField("restaurantName", event.target.value)}
                  type="text"
                  value={profileForm.restaurantName}
                />
              </label>
            </div>

            <p className="profile-admin-note">
              To change owner name, email address, or phone number, contact NaijaEats admin support.
            </p>

            <label htmlFor="profile-address">
              Restaurant address
              <textarea
                id="profile-address"
                name="address"
                onChange={(event) => updateProfileField("address", event.target.value)}
                rows={3}
                value={profileForm.address}
              />
            </label>

            <button className="profile-save-button" type="submit">
              Save profile
            </button>
          </form>
        </section>
      ) : null}

      <section className="money-box" aria-labelledby="money-heading">
        <div className="panel-heading">
          <div>
            <p>Money</p>
            <h2 id="money-heading">Earnings and payouts</h2>
          </div>
          <button type="button" onClick={viewPayouts}>
            View payouts
          </button>
        </div>

        <div className="money-summary-grid">
          {moneySummary.map((item) => (
            <article key={item.label}>
              <p>{item.label}</p>
              <strong>{item.value}</strong>
              <span>{item.detail}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="profile-overview-grid" aria-label="Owner profile details">
        <article className="dashboard-panel profile-details-card">
          <div className="panel-heading">
            <div>
              <p>Owner</p>
              <h2>Account information</h2>
            </div>
          </div>
          <dl className="profile-definition-list">
            {ownerDetails.map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="dashboard-panel profile-details-card">
          <div className="panel-heading">
            <div>
              <p>Restaurant</p>
              <h2>Business profile</h2>
            </div>
          </div>
          <dl className="profile-definition-list">
            {restaurantDetails.map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <section className="profile-grid" aria-label="Restaurant owner controls">
        <article className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <p>Verification</p>
              <h2>Compliance status</h2>
            </div>
          </div>

          <div className="profile-status-list">
            {verificationItems.length ? (
              verificationItems.map((item) => (
                <div key={item.key}>
                  <span>
                    {item.label}
                    {item.documentName ? <small>{item.documentName}</small> : null}
                  </span>
                  <div className="verification-actions">
                    <strong className={item.status === "Verified" ? "verified-status" : "pending-status"}>
                      {uploadingVerificationKey === item.key ? "Uploading..." : item.status}
                    </strong>
                    {item.key === "business_registration" || item.key === "food_handler_permit" ? (
                      <label className="document-upload-button">
                        Upload
                        <input
                          accept="application/pdf,image/jpeg,image/png,image/webp"
                          disabled={uploadingVerificationKey === item.key}
                          onChange={(event) => {
                            void handleVerificationUpload(item.key, event.target.files?.[0] ?? null);
                            event.target.value = "";
                          }}
                          type="file"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <div>
                <span>Compliance status</span>
                <strong className="pending-status">Loading...</strong>
              </div>
            )}
          </div>
        </article>

        <article className="dashboard-panel payout-details-panel" id="payout-details">
          <div className="panel-heading">
            <div>
              <p>Payouts</p>
              <h2>Settlement account</h2>
            </div>
            <button type="button" onClick={startEditingSettlement}>
              Update
            </button>
          </div>

          <div className="payout-card">
            <span>{settlementAccount?.bankName ?? "Settlement account not added"}</span>
            <strong>{settlementAccount?.accountNumber ?? "Add bank details"}</strong>
            <p>
              {settlementAccount?.accountName ?? "Add the restaurant payout account"} ·{" "}
              {settlementAccount?.payoutSchedule ?? "Weekly Friday"} · {formatNaira(earnings?.availableBalance ?? 0)}{" "}
              pending
            </p>
          </div>

          {isEditingSettlement ? (
            <form className="settlement-form" onSubmit={handleSettlementSubmit}>
              <label htmlFor="settlement-bank-name">
                Bank name
                <input
                  id="settlement-bank-name"
                  name="bankName"
                  onChange={(event) => updateSettlementField("bankName", event.target.value)}
                  type="text"
                  value={settlementForm.bankName}
                />
              </label>

              <label htmlFor="settlement-account-number">
                Account number
                <input
                  id="settlement-account-number"
                  inputMode="numeric"
                  name="accountNumber"
                  onChange={(event) => updateSettlementField("accountNumber", event.target.value)}
                  type="text"
                  value={settlementForm.accountNumber}
                />
              </label>

              <label htmlFor="settlement-account-name">
                Account name
                <input
                  id="settlement-account-name"
                  name="accountName"
                  onChange={(event) => updateSettlementField("accountName", event.target.value)}
                  type="text"
                  value={settlementForm.accountName}
                />
              </label>

              <label htmlFor="settlement-payout-schedule">
                Payout schedule
                <input
                  id="settlement-payout-schedule"
                  name="payoutSchedule"
                  onChange={(event) => updateSettlementField("payoutSchedule", event.target.value)}
                  type="text"
                  value={settlementForm.payoutSchedule}
                />
              </label>

              <div className="settlement-form-actions">
                <button type="button" onClick={() => setIsEditingSettlement(false)}>
                  Cancel
                </button>
                <button type="submit">Save account</button>
              </div>
            </form>
          ) : null}
        </article>
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <p>History</p>
            <h2>Order history</h2>
          </div>
          <button type="button" onClick={handleDownloadReport}>
            Download report
          </button>
        </div>

        <div className="order-history-table">
          {orderHistory.length ? (
            orderHistory.map((order) => (
              <article key={order.id}>
                <div>
                  <h3>{order.id}</h3>
                  <p>{order.customer}</p>
                </div>
                <span>{order.items}</span>
                <strong>{formatNaira(order.totalAmount)}</strong>
                <span>{formatOrderDate(order.createdAt)}</span>
                <em className={order.status === "Delivered" ? "verified-status" : "pending-status"}>
                  {order.status}
                </em>
              </article>
            ))
          ) : (
            <article>
              <div>
                <h3>No orders yet</h3>
                <p>Completed and active customer orders will appear here.</p>
              </div>
              <span>Order items unavailable</span>
              <strong>{formatNaira(0)}</strong>
              <span>Date unavailable</span>
              <em className="pending-status">Waiting</em>
            </article>
          )}
        </div>
      </section>

      <section className="dashboard-panel account-actions-panel">
        <div>
          <h2>Account actions</h2>
          <p>Manage security settings, notification preferences, and restaurant account access.</p>
        </div>
        <div>
          <button type="button" onClick={handleSendPasswordResetLink}>
            Change password
          </button>
          <button className="danger-action" type="button" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}
