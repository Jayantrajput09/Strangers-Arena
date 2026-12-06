import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";

const NOTIFICATIONS = [
  { id: 1, type: "challenge", text: "Rahul Sharma challenged you in Python.", time: "2h ago" },
  { id: 2, type: "level", text: "You reached Level 8 — Skilled Challenger.", time: "1d ago" },
  { id: 3, type: "reward", text: "You earned +250 XP from a React challenge.", time: "3d ago" },
];

function Notifications() {
  return (
    <div className="page">
      <section className="section">
        <SectionHeading
          eyebrow="NOTIFICATIONS"
          title="Everything you missed."
          description="Challenge requests, rewards, and arena updates."
        />

        {NOTIFICATIONS.length ? (
          <ul className="notifications-list">
            {NOTIFICATIONS.map((n) => (
              <li key={n.id} className="notification-item">
                <div className={`notification-dot nd-${n.type}`} />
                <div className="notification-body">
                  <strong>{n.text}</strong>
                  <span>{n.time}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <h3>All caught up.</h3>
            <p>No new notifications.</p>
          </div>
        )}

        <div className="empty-actions">
          <Button to="/challenges" variant="primary">
            Go to Challenges
          </Button>
        </div>
      </section>
    </div>
  );
}

export default Notifications;