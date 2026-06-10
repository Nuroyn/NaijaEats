import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { loginRestaurant } from "../services/auth";

type LoginForm = {
  email: string;
  password: string;
  rememberDevice: boolean;
};

const initialForm: LoginForm = {
  email: "",
  password: "",
  rememberDevice: true,
};

const protectedRedirectPaths = ["/", "/orders", "/menu", "/settings", "/staff", "/profile"];

export function LoginPage() {
  useDocumentTitle("Restaurant login | NaijaEats");

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedRedirectPath = searchParams.get("redirect") || "/";
  const redirectPath = protectedRedirectPaths.includes(requestedRedirectPath) ? requestedRedirectPath : "/";
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField<Key extends keyof LoginForm>(key: Key, value: LoginForm[Key]) {
    setForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const email = form.email.trim();

    if (!email || !form.password) {
      setMessage("");
      setError("Enter your restaurant email and password.");
      return;
    }

    if (!email.includes("@")) {
      setMessage("");
      setError("Enter a valid email address.");
      return;
    }

    try {
      setError("");
      setMessage("Signing in...");
      await loginRestaurant({ email, password: form.password });
      setMessage("Signed in. Redirecting to your dashboard.");
      navigate(redirectPath, { replace: true });
    } catch (authError) {
      setMessage("");
      setError(authError instanceof Error ? authError.message : "Login failed.");
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setMessage("Google OAuth is not connected to the backend yet.");
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero" aria-labelledby="login-heading">
        <Link className="auth-brand" to="/">
          <img src={logo} alt="" />
          <span>NaijaEats</span>
        </Link>
        <div>
          <p>Restaurant dashboard</p>
          <h1 id="login-heading">Sign in to manage orders.</h1>
          <span>Accept orders, update preparation status, pause the kitchen, and control menu availability.</span>
        </div>
      </section>

      <section className="auth-card" aria-label="Restaurant login form">
        {(location.state as { sessionExpired?: boolean } | null)?.sessionExpired ? (
          <p className="auth-message auth-error">Your session has expired. Sign in again to continue.</p>
        ) : null}

        {redirectPath !== "/" ? (
          <p className="auth-message auth-info">Please sign in to continue to {redirectPath}.</p>
        ) : null}

        <button className="google-button" type="button" onClick={handleGoogleLogin}>
          <span aria-hidden="true">G</span>
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or sign in with email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="restaurant-login-email">
            Email address
            <input
              autoComplete="email"
              id="restaurant-login-email"
              name="email"
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="owner@restaurant.com"
              type="email"
              value={form.email}
            />
          </label>

          <label htmlFor="restaurant-login-password">
            Password
            <input
              autoComplete="current-password"
              id="restaurant-login-password"
              name="password"
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="Your password"
              type="password"
              value={form.password}
            />
          </label>

          <div className="auth-options">
            <label className="auth-check" htmlFor="remember-device">
              <input
                checked={form.rememberDevice}
                id="remember-device"
                name="rememberDevice"
                onChange={(event) => updateField("rememberDevice", event.target.checked)}
                type="checkbox"
              />
              <span>Remember this device</span>
            </label>

            <button type="button" onClick={() => setMessage("Password reset email flow can be connected next.")}>
              Forgot password?
            </button>
          </div>

          {error ? <p className="auth-message auth-error">{error}</p> : null}
          {message ? <p className="auth-message auth-success">{message}</p> : null}

          <button className="auth-submit" type="submit">
            Sign in
          </button>
        </form>

        <p className="auth-switch">
          New restaurant? <Link to="/signup">Create dashboard account</Link>
        </p>
      </section>
    </main>
  );
}
