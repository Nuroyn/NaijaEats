import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { signupCustomer } from "../services/auth";

type SignUpForm = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  acceptsTerms: boolean;
};

const initialForm: SignUpForm = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  acceptsTerms: false,
};

export function SignUpPage() {
  useDocumentTitle("Create account | NaijaEats");

  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField<Key extends keyof SignUpForm>(key: Key, value: SignUpForm[Key]) {
    setForm((currentForm) => ({
      ...currentForm,
      [key]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName || !email || !phone || !form.password) {
      setFormNotice("");
      setFormError("Fill in your name, email, phone number, and password.");
      return;
    }

    if (!email.includes("@")) {
      setFormNotice("");
      setFormError("Enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setFormNotice("");
      setFormError("Use at least 8 characters for your password.");
      return;
    }

    if (!form.acceptsTerms) {
      setFormNotice("");
      setFormError("Accept the terms before creating your account.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      await signupCustomer({
        fullName,
        email,
        phone,
        password: form.password,
      });
      setFormNotice("Account created. Redirecting to your profile.");
      navigate("/profile", { replace: true });
    } catch (error) {
      setFormNotice("");
      setFormError(error instanceof Error ? error.message : "Unable to create your account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleGoogleSignUp() {
    setFormError("");
    setFormNotice("Google signup is optional. Connect this button to Google OAuth when your auth provider is ready.");
  }

  return (
    <main className="page-shell auth-page">
      <Header />

      <section className="auth-layout" aria-labelledby="signup-heading">
        <div className="auth-intro">
          <p>Customer account</p>
          <h1 id="signup-heading">Create your NaijaEats account.</h1>
          <span>
            Save delivery addresses, reorder favorite meals, and track every order from kitchen to doorstep.
          </span>
        </div>

        <div className="auth-panel" aria-label="Sign up form">
          <button className="google-auth-button" type="button" onClick={handleGoogleSignUp}>
            <span aria-hidden="true">G</span>
            Continue with Google
          </button>

          <div className="auth-divider">
            <span>or sign up with email</span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="signup-name">
              Full name
              <input
                id="signup-name"
                name="fullName"
                onChange={(event) => updateField("fullName", event.target.value)}
                placeholder="Your full name"
                type="text"
                value={form.fullName}
              />
            </label>

            <label htmlFor="signup-email">
              Email address
              <input
                id="signup-email"
                name="email"
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={form.email}
              />
            </label>

            <label htmlFor="signup-phone">
              Phone number
              <input
                id="signup-phone"
                name="phone"
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="+234 801 234 5678"
                type="tel"
                value={form.phone}
              />
            </label>

            <label htmlFor="signup-password">
              Password
              <input
                id="signup-password"
                name="password"
                onChange={(event) => updateField("password", event.target.value)}
                placeholder="At least 8 characters"
                type="password"
                value={form.password}
              />
            </label>

            <label className="auth-check" htmlFor="signup-terms">
              <input
                checked={form.acceptsTerms}
                id="signup-terms"
                name="acceptsTerms"
                onChange={(event) => updateField("acceptsTerms", event.target.checked)}
                type="checkbox"
              />
              <span>I agree to the NaijaEats terms and privacy policy.</span>
            </label>

            {formError ? <p className="auth-message auth-error">{formError}</p> : null}
            {formNotice ? <p className="auth-message auth-success">{formNotice}</p> : null}

            <button className="auth-submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </section>

      <Footer />
    </main>
  );
}
