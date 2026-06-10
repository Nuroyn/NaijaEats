import { type FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { loginRider } from "../services/auth";

export function LoginPage() {
  useDocumentTitle("Rider sign in | NaijaEats");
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
      await loginRider({ email: email.trim(), password });
      const redirectPath = (location.state as { from?: string } | null)?.from ?? "/";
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
        <p>Rider login</p>
        <h1>Sign in to deliver.</h1>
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
        <button disabled={isSubmitting} type="submit">{isSubmitting ? "Signing in..." : "Sign in"}</button>
      </form>

      <p className="auth-switch">New rider? <Link to="/signup">Create account</Link></p>
    </main>
  );
}
