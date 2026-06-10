import { type FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { loginCustomer } from "../services/auth";

export function LoginPage() {
  useDocumentTitle("Sign in | NaijaEats");
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await loginCustomer({ email: email.trim(), password });
      const redirectPath = (location.state as { from?: string } | null)?.from ?? "/account";
      navigate(redirectPath, { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="screen auth-screen">
      <section className="screen-header">
        <p>Welcome back</p>
        <h1>Sign in to continue.</h1>
      </section>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
        </label>
        <label>
          Password
          <input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="primary-action" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="auth-switch">New to NaijaEats? <Link to="/signup">Create account</Link></p>
    </main>
  );
}
