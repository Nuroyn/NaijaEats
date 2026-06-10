import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { signupRider } from "../services/auth";

export function SignUpPage() {
  useDocumentTitle("Create rider account | NaijaEats");
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!fullName.trim() || !email.trim() || !phone.trim() || password.length < 8) {
      setError("Enter your name, email, phone, and an 8-character password.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await signupRider({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password });
      navigate("/", { replace: true });
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Unable to create rider account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="screen auth-screen">
      <section className="screen-header">
        <p>Rider account</p>
        <h1>Create your rider account.</h1>
      </section>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input autoComplete="name" onChange={(event) => setFullName(event.target.value)} type="text" value={fullName} />
        </label>
        <label>
          Email
          <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
        </label>
        <label>
          Phone
          <input autoComplete="tel" onChange={(event) => setPhone(event.target.value)} type="tel" value={phone} />
        </label>
        <label>
          Password
          <input autoComplete="new-password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button disabled={isSubmitting} type="submit">{isSubmitting ? "Creating..." : "Create account"}</button>
      </form>

      <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
    </main>
  );
}
