import { useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { clearRiderAuth, getRiderAuth } from "../services/auth";

export function ProfilePage() {
  useDocumentTitle("Profile | NaijaEats Rider");
  const navigate = useNavigate();
  const auth = getRiderAuth();
  const displayName = auth?.fullName ?? "Rider Partner";

  function handleSignOut() {
    clearRiderAuth();
    navigate("/login", { replace: true });
  }

  return (
    <main className="screen">
      <section className="profile-hero">
        <div className="avatar">{displayName.charAt(0).toUpperCase()}</div>
        <div>
          <p>Rider profile</p>
          <h1>{displayName}</h1>
          <span>{auth?.email ?? "Bike · Lagos Island zone"}</span>
        </div>
      </section>

      <section className="settings-list">
        <button type="button">Vehicle details</button>
        <button type="button">Bank account</button>
        <button type="button">Support</button>
        <button onClick={handleSignOut} type="button">Sign out</button>
      </section>
    </main>
  );
}
