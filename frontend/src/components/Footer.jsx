import { Link } from "react-router-dom";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="brand-mark">SA</span>
          <span className="brand-text">
            Stranger<span>Arena</span>
          </span>
        </div>

        <nav className="footer-links" aria-label="Footer">
          <Link to="/explore">Explore</Link>
          <Link to="/challenges">Challenges</Link>
          <Link to="/leaderboard">Leaderboard</Link>
          <Link to="/dashboard">Dashboard</Link>
        </nav>

        <p className="footer-copy">
          © {year} StrangerArena. Prove what you know.
        </p>
      </div>
    </footer>
  );
}

export default Footer;