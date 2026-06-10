import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { loginCustomer } from "../services/auth";

type LoginForm = {
  email: string;
  password: string;
  rememberMe: boolean;
};

const initialForm: LoginForm = {
  email: "",
  password: "",
  rememberMe: true,
};

export function LoginPage() {
  useDocumentTitle("Sign in | NaijaEats");

  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      setFormNotice("");
      setFormError("Enter your email address and password.");
      return;
    }

    if (!email.includes("@")) {
      setFormNotice("");
      setFormError("Enter a valid email address.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      await loginCustomer({
        email,
        password: form.password,
      });
      setFormNotice("Signed in. Redirecting to your account.");
      const redirectPath = (location.state as { from?: string } | null)?.from ?? "/profile";
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setFormNotice("");
      setFormError(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleGoogleLogin() {
    setFormError("");
    setFormNotice("Google sign in is optional. Connect this button to Google OAuth when your auth provider is ready.");
  }

  function handleForgotPassword() {
    setFormError("");
    setFormNotice("Password reset is ready for a future email reset flow.");
  }

  return (
    <main className="page-shell auth-page">
      <Header />

      <section className="auth-layout" aria-labelledby="login-heading">
        <div className="auth-intro">
          <p>Welcome back</p>
          <h1 id="login-heading">Sign in and get back to your next meal.</h1>
          <span>
            Track active orders, repeat your favorites, and keep your delivery details ready for faster checkout.
          </span>
        </div>

        <div className="auth-panel" aria-label="Login form">
          <button className="google-auth-button" type="button" onClick={handleGoogleLogin}>
            <span aria-hidden="true">G</span>
            Continue with Google
          </button>

          <div className="auth-divider">
            <span>or sign in with email</span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">
              Email address
              <input
                autoComplete="email"
                id="login-email"
                name="email"
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={form.email}
              />
            </label>

            <label htmlFor="login-password">
              Password
              <input
                autoComplete="current-password"
                id="login-password"
                name="password"
                onChange={(event) => updateField("password", event.target.value)}
                placeholder="Your password"
                type="password"
                value={form.password}
              />
            </label>

            <div className="auth-options">
              <label className="auth-check" htmlFor="login-remember">
                <input
                  checked={form.rememberMe}
                  id="login-remember"
                  name="rememberMe"
                  onChange={(event) => updateField("rememberMe", event.target.checked)}
                  type="checkbox"
                />
                <span>Remember me</span>
              </label>

              <button type="button" onClick={handleForgotPassword}>
                Forgot password?
              </button>
            </div>

            {formError ? <p className="auth-message auth-error">{formError}</p> : null}
            {formNotice ? <p className="auth-message auth-success">{formNotice}</p> : null}

            <button className="auth-submit" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            New to NaijaEats? <Link to="/signup">Create account</Link>
          </p>
        </div>
      </section>

      <Footer />
    </main>
  );
}
