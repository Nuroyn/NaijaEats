import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { resetRestaurantPassword } from "../services/auth";

type ResetPasswordPageProps = {
  token: string;
};

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  useDocumentTitle("Reset password | NaijaEats");

  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password.length < 8) {
      setMessage("");
      setError("Use a password of at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("");
      setError("Passwords do not match.");
      return;
    }

    try {
      setError("");
      setMessage("Resetting password...");
      const response = await resetRestaurantPassword(token, password);
      setMessage(response.message);
      window.setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (resetError) {
      setMessage("");
      setError(resetError instanceof Error ? resetError.message : "Unable to reset password.");
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero" aria-labelledby="reset-password-heading">
        <Link className="auth-brand" to="/">
          <img src={logo} alt="" />
          <span>NaijaEats</span>
        </Link>
        <div>
          <p>Restaurant dashboard</p>
          <h1 id="reset-password-heading">Create a new password.</h1>
          <span>Use the reset link sent to your restaurant account email.</span>
        </div>
      </section>

      <section className="auth-card" aria-label="Reset password form">
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-password">
            New password
            <input
              autoComplete="new-password"
              id="reset-password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              type="password"
              value={password}
            />
          </label>

          <label htmlFor="reset-confirm-password">
            Confirm new password
            <input
              autoComplete="new-password"
              id="reset-confirm-password"
              name="confirmPassword"
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat password"
              type="password"
              value={confirmPassword}
            />
          </label>

          {error ? <p className="auth-message auth-error">{error}</p> : null}
          {message ? <p className="auth-message auth-success">{message}</p> : null}

          <button className="auth-submit" type="submit">
            Reset password
          </button>
        </form>
      </section>
    </main>
  );
}
