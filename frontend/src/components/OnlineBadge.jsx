import { useEffect, useState } from "react";

const ACTIVE_WINDOW_MS = 90_000;

function timeAgo(iso) {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return "just now";
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function OnlineBadge({ user, size = "md", showLabel = true }) {
  /* Force re-render every 30s so "last seen X" stays fresh */
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  if (!user) return null;

  const online =
    user.isOnline &&
    user.lastSeenAt &&
    Date.now() - new Date(user.lastSeenAt).getTime() < ACTIVE_WINDOW_MS;

  const ago = timeAgo(user.lastSeenAt);

  if (size === "dot") {
    return (
      <span
        className={`online-dot ${online ? "online" : "offline"}`}
        title={online ? "Online" : ago ? `Last seen ${ago}` : "Offline"}
        aria-label={online ? "Online" : "Offline"}
      />
    );
  }

  return (
    <span className={`online-badge ${online ? "online" : "offline"}`}>
      <span className={`online-dot ${online ? "online" : "offline"}`} />
      {showLabel && (
        <span className="online-label">
          {online ? "Online" : ago ? `Last seen ${ago}` : "Offline"}
        </span>
      )}
    </span>
  );
}

export default OnlineBadge;