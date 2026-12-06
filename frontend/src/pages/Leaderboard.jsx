import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Avatar from "../components/Avatar";
import SectionHeading from "../components/SectionHeading";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { useSocial } from "../context/SocialContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";

const SORTS = [
  { value: "reputation", label: "Reputation" },
  { value: "xp", label: "XP" },
  { value: "level", label: "Level" },
];

function Leaderboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser } = useAuth();
  const { allUsers, isFollowing, toggleFollow } = useSocial();

  const [sortBy, setSortBy] = useState("reputation");
  const [localUsers, setLocalUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  /* Fetch users directly (ensures fresh data + all users) */
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get("/api/users")
      .then(({ users }) => {
        if (mounted) setLocalUsers(users || []);
      })
      .catch((err) => console.error("Leaderboard load:", err))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  /* Combine backend users + social context users */
  const users = useMemo(() => {
    const map = new Map();

    for (const u of allUsers || []) map.set(u.id, u);
    for (const u of localUsers || []) map.set(u.id, { ...map.get(u.id), ...u });
    if (currentUser) map.set(currentUser.id, currentUser);

    return [...map.values()];
  }, [allUsers, localUsers, currentUser]);

  const board = useMemo(() => {
    const eligible = users.filter(
      (u) => (u.xp ?? 0) > 0 || (u.reputation ?? 0) > 0 || (u.level ?? 1) > 1,
    );

    const sorted = [...eligible].sort((a, b) => {
      if (sortBy === "xp") return (b.xp ?? 0) - (a.xp ?? 0);
      if (sortBy === "level") return (b.level ?? 0) - (a.level ?? 0);
      return (b.reputation ?? 0) - (a.reputation ?? 0);
    });

    return sorted.map((u, i) => ({ ...u, rank: i + 1 }));
  }, [users, sortBy]);

  const myRank = useMemo(() => {
    if (!currentUser) return 0;
    const idx = board.findIndex((u) => u.id === currentUser.id);
    return idx === -1 ? 0 : idx + 1;
  }, [board, currentUser]);

  const handleFollow = (e, person) => {
    e.stopPropagation();
    const wasFollowing = isFollowing(person.id);
    toggleFollow(person.id);
    toast.success(
      wasFollowing ? `Unfollowed ${person.name}` : `Following ${person.name}`,
    );
  };

  return (
    <div className="page leaderboard-page">
      <section className="section">
        <div className="section-row">
          <SectionHeading
            eyebrow="LEADERBOARD"
            title="Top players in the arena."
            description="Ranked by real performance. Tap any player to view their profile."
          />

          <div className="leaderboard-filters">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort by"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state empty-state-lg">
            <h3>Loading players…</h3>
          </div>
        ) : board.length === 0 ? (
          <div className="empty-state empty-state-lg">
            <h3>No ranked players yet.</h3>
            <p>Win your first challenge to appear on the leaderboard.</p>
            <div className="empty-actions">
              <Button to="/find-match" variant="primary">
                Find a match
              </Button>
            </div>
          </div>
        ) : (
          <ul className="leaderboard-list">
            {board.map((p) => {
              const isMe = p.id === currentUser?.id;
              const following = isFollowing(p.id);

              return (
                <li key={p.id}>
                  <div
                    className={`leaderboard-row ${
                      p.rank <= 3 ? `rank-${p.rank}` : ""
                    } ${isMe ? "leaderboard-you" : ""}`}
                  >
                    <button
                      type="button"
                      className="leaderboard-row-clickable"
                      onClick={() => navigate(`/profile?user=${p.id}`)}
                      aria-label={`View ${p.name}'s profile`}
                    >
                      <span className="leaderboard-rank">#{p.rank}</span>

                      <Avatar
                        src={p.avatar}
                        initials={p.initials}
                        alt={p.name}
                        size="sm"
                        shape="round"
                      />

                      <div className="leaderboard-body">
                        <strong>
                          {p.username || p.name}
                          {isMe ? " (you)" : ""}
                        </strong>
                        <span>
                          {p.name} · Lv. {p.level ?? 1}
                          {p.title && ` · ${p.title}`}
                        </span>
                      </div>

                      <div className="leaderboard-stats">
                        <span>🏆 {p.reputation ?? 0}</span>
                        <span>⚡ {(p.xp ?? 0).toLocaleString()}</span>
                      </div>
                    </button>

                    {!isMe && (
                      <button
                        type="button"
                        className={`follow-btn ${
                          following ? "following" : ""
                        }`}
                        onClick={(e) => handleFollow(e, p)}
                        aria-label={
                          following
                            ? `Unfollow ${p.name}`
                            : `Follow ${p.name}`
                        }
                      >
                        {following ? "Following" : "Follow"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {currentUser && myRank > 0 && (
          <p className="leaderboard-me-note">
            You're ranked <strong>#{myRank}</strong> of {board.length}.
          </p>
        )}
      </section>
    </div>
  );
}

export default Leaderboard;