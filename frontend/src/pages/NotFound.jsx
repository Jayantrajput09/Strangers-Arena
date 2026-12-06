import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="page not-found">
      <div className="not-found-card">
        <span className="not-found-code">404</span>
        <h1>Outside the arena.</h1>
        <p>The page you're looking for doesn't exist — or was moved.</p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;