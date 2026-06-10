import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import logo from "../assets/naijaeats-logo.svg";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { signupRestaurant } from "../services/auth";

type SignUpForm = {
  restaurantName: string;
  ownerName: string;
  email: string;
  phone: string;
  password: string;
  acceptsTerms: boolean;
};

const initialForm: SignUpForm = {
  restaurantName: "",
  ownerName: "",
  email: "",
  phone: "",
  password: "",
  acceptsTerms: false,
};

export function SignUpPage() {
  useDocumentTitle("Restaurant signup | NaijaEats");

  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField<Key extends keyof SignUpForm>(key: Key, value: SignUpForm[Key]) {
    setForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const restaurantName = form.restaurantName.trim();
    const ownerName = form.ownerName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!restaurantName || !ownerName || !email || !phone || !form.password) {
      setMessage("");
      setError("Fill in restaurant, owner, email, phone, and password.");
      return;
    }

    if (!email.includes("@")) {
      setMessage("");
      setError("Enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setMessage("");
      setError("Use at least 8 characters for your password.");
      return;
    }

    if (!form.acceptsTerms) {
      setMessage("");
      setError("Accept the partner terms before creating your account.");
      return;
    }

    try {
      setError("");
      setMessage("Creating restaurant account...");
      await signupRestaurant({
        restaurantName,
        ownerName,
        email,
        phone,
        password: form.password,
      });
      setMessage("Restaurant account created. Redirecting to your dashboard.");
      navigate("/", { replace: true });
    } catch (authError) {
      setMessage("");
      setError(authError instanceof Error ? authError.message : "Signup failed.");
    }
  }

  async function handleGoogleSignup() {
    setError("");
    setMessage("Google OAuth is not connected to the backend yet.");
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero" aria-labelledby="signup-heading">
        <Link className="auth-brand" to="/">
          <img src={logo} alt="" />
          <span>NaijaEats</span>
        </Link>
        <div>
          <p>Restaurant partner</p>
          <h1 id="signup-heading">Create your restaurant dashboard.</h1>
          <span>Set up your kitchen profile, receive orders, and manage your menu from one workspace.</span>
        </div>
      </section>

      <section className="auth-card" aria-label="Restaurant signup form">
        <button className="google-button" type="button" onClick={handleGoogleSignup}>
          <span aria-hidden="true">G</span>
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or sign up with email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="restaurant-name">
            Restaurant name
            <input
              id="restaurant-name"
              name="restaurantName"
              onChange={(event) => updateField("restaurantName", event.target.value)}
              placeholder="Mama T's Kitchen"
              type="text"
              value={form.restaurantName}
            />
          </label>

          <label htmlFor="owner-name">
            Owner or manager name
            <input
              id="owner-name"
              name="ownerName"
              onChange={(event) => updateField("ownerName", event.target.value)}
              placeholder="Full name"
              type="text"
              value={form.ownerName}
            />
          </label>

          <label htmlFor="restaurant-signup-email">
            Email address
            <input
              autoComplete="email"
              id="restaurant-signup-email"
              name="email"
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="owner@restaurant.com"
              type="email"
              value={form.email}
            />
          </label>

          <label htmlFor="restaurant-phone">
            Phone number
            <input
              id="restaurant-phone"
              name="phone"
              onChange={(event) => updateField("phone", event.target.value)}
              placeholder="+234 801 234 5678"
              type="tel"
              value={form.phone}
            />
          </label>

          <label htmlFor="restaurant-signup-password">
            Password
            <input
              autoComplete="new-password"
              id="restaurant-signup-password"
              name="password"
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="At least 8 characters"
              type="password"
              value={form.password}
            />
          </label>

          <label className="auth-check" htmlFor="partner-terms">
            <input
              checked={form.acceptsTerms}
              id="partner-terms"
              name="acceptsTerms"
              onChange={(event) => updateField("acceptsTerms", event.target.checked)}
              type="checkbox"
            />
            <span>I agree to the NaijaEats restaurant partner terms.</span>
          </label>

          {error ? <p className="auth-message auth-error">{error}</p> : null}
          {message ? <p className="auth-message auth-success">{message}</p> : null}

          <button className="auth-submit" type="submit">
            Create account
          </button>
        </form>

        <p className="auth-switch">
          Already have a dashboard? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
