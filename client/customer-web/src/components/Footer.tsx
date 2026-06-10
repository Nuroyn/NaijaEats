import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-showcase">
        <div className="footer-brand">
          <p>NaijaEats</p>
          <h2>Good food should never feel far away.</h2>
        </div>

        <form className="footer-signup">
          <label htmlFor="footer-email">Get offers and food updates</label>
          <div>
            <input id="footer-email" name="email" placeholder="Email address" type="email" />
            <button type="submit">Subscribe</button>
          </div>
        </form>
      </div>

      <div className="footer-main">
        <p className="footer-summary">Fresh Nigerian meals from restaurants near you.</p>

        <div className="footer-links">
          <section aria-labelledby="customer-links">
            <h3 id="customer-links">Customers</h3>
            <Link to="/restaurants">Restaurants</Link>
            <Link to="/orders">Track order</Link>
            <Link to="/help">Help center</Link>
          </section>

          <section aria-labelledby="partner-links">
            <h3 id="partner-links">Partners</h3>
            <Link to="/restaurant-signup">Join as restaurant</Link>
            <Link to="/rider-signup">Become a rider</Link>
          </section>

          <section aria-labelledby="company-links">
            <h3 id="company-links">Company</h3>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </section>
        </div>
      </div>

      <div className="footer-meta">
        <span>© 2026 NaijaEats</span>
        <span>Lagos, Nigeria</span>
      </div>
    </footer>
  );
}
