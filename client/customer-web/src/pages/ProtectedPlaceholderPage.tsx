import { Link } from "react-router-dom";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

type ProtectedPlaceholderPageProps = {
  heading: string;
  title: string;
};

export function ProtectedPlaceholderPage({ heading, title }: ProtectedPlaceholderPageProps) {
  useDocumentTitle(`${title} | NaijaEats`);

  return (
    <main className="page-shell profile-page">
      <Header />
      <section className="profile-hero" aria-labelledby="placeholder-heading">
        <div>
          <p>{heading}</p>
          <h1 id="placeholder-heading">{title}</h1>
          <span>This account area is ready for the ordering workflow to be connected next.</span>
        </div>
        <Link className="profile-primary-action" to="/restaurants">
          Browse restaurants
        </Link>
      </section>
      <Footer />
    </main>
  );
}
