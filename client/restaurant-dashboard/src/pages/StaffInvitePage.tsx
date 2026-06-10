import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { acceptStaffInvitation, fetchStaffInvitation, type StaffInvitation } from "../services/auth";

type StaffInvitePageProps = {
  token: string;
};

export function StaffInvitePage({ token }: StaffInvitePageProps) {
  useDocumentTitle("Accept staff invite | NaijaEats");

  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<StaffInvitation | null>(null);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    fetchStaffInvitation(token)
      .then((response) => {
        if (isMounted) {
          setInvitation(response.invitation);
          setError("");
        }
      })
      .catch((inviteError) => {
        if (isMounted) {
          setError(inviteError instanceof Error ? inviteError.message : "Unable to load staff invitation.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!phone.trim() || password.length < 8) {
      setMessage("");
      setError("Enter your phone number and a password of at least 8 characters.");
      return;
    }

    try {
      setError("");
      setMessage("Accepting invitation...");
      await acceptStaffInvitation(token, {
        phone: phone.trim(),
        password,
      });
      setMessage("Invitation accepted. Redirecting to the dashboard.");
      navigate("/", { replace: true });
    } catch (inviteError) {
      setMessage("");
      setError(inviteError instanceof Error ? inviteError.message : "Unable to accept invitation.");
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero" aria-labelledby="staff-invite-heading">
        <Link className="auth-brand" to="/">
          <img src={logo} alt="" />
          <span>NaijaEats</span>
        </Link>
        <div>
          <p>Restaurant staff invite</p>
          <h1 id="staff-invite-heading">Join {invitation?.restaurantName ?? "this restaurant"}.</h1>
          <span>
            {invitation
              ? `${invitation.role} access: ${invitation.access}.`
              : "Loading your restaurant dashboard invitation."}
          </span>
        </div>
      </section>

      <section className="auth-card" aria-label="Accept staff invitation form">
        {invitation ? (
          <p className="auth-message auth-info">
            Invited as {invitation.name} using {invitation.email}.
          </p>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="staff-invite-phone">
            Phone number
            <input
              autoComplete="tel"
              id="staff-invite-phone"
              name="phone"
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+234..."
              type="tel"
              value={phone}
            />
          </label>

          <label htmlFor="staff-invite-password">
            Create password
            <input
              autoComplete="new-password"
              id="staff-invite-password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              type="password"
              value={password}
            />
          </label>

          {error ? <p className="auth-message auth-error">{error}</p> : null}
          {message ? <p className="auth-message auth-success">{message}</p> : null}

          <button className="auth-submit" disabled={!invitation} type="submit">
            Accept invitation
          </button>
        </form>
      </section>
    </main>
  );
}
