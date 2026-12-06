import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import OnlineBadge from "../components/OnlineBadge";
import { api } from "../lib/api";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useToast } from "../context/ToastContext";

const CATEGORY_META = {
  music: { label: "Music", icon: "🎵" },
  gaming: { label: "Gaming", icon: "🎮" },
  coding: { label: "Coding", icon: "💻" },
  movies: { label: "Movies", icon: "🎬" },
};

/* ---------- Score → label + color ---------- */
function scoreMeta(score) {
  if (score >= 85) return { label: "Soulmates 🔥", tone: "epic" };
  if (score >= 70) return { label: "Great vibe", tone: "great" };
  if (score >= 50) return { label: "Solid match", tone: "good" };
  if (score >= 25) return { label: "Some overlap", tone: "ok" };
  return { label: "Low overlap", tone: "low" };
}

function VibeMatch() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useUser();
  const { isFollowing, toggleFollow } = useSocial();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get("/api/users/vibe-match")
      .then(({ matches }) => {
        if (mounted) setMatches(matches || []);
      })
      .catch((e) => {
        if (mounted) setError(e.message || "Failed to load matches.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const myInterestCount = useMemo(() => {
    const i = user?.interests || {};
    return (
      (i.music?.length || 0) +
      (i.gaming?.length || 0) +
      (i.coding?.length || 0) +
      (i.movies?.length || 0)
    );
  }, [user]);

  const handleFollow = (person) => {
    const wasFollowing = isFollowing(person.id);
    toggleFollow(person.id);
    toast.success(
      wasFollowing ? `Unfollowed ${person.name}` : `Following ${person.name}`,
    );
  };

  return (
    <div className="page">
      <section className="section">
        <SectionHeading
          eyebrow="VIBE MATCH"
          title="Find people you'll click with."
          description="Compatibility score based on shared music, gaming, coding and movie interests."
        />

        {/* ---------- My interests banner ---------- */}
        <div className="vibe-you-banner">
          <div className="vibe-you-info">
            <span className="vibe-you-emoji" aria-hidden="true">🎯</span>
            <div>
              <strong>Your vibe is set.</strong>
              <span>
                You've picked <strong>{myInterestCount}</strong> interest
                {myInterestCount === 1 ? "" : "s"}. More picks = better matches.
              </span>
            </div>
          </div>
          <Link to="/profile" className="btn btn-secondary btn-sm">
            Edit interests
          </Link>
        </div>

        {/* ---------- Results ---------- */}
        {loading ? (
          <div className="empty-state empty-state-lg">
            <h3>Scanning the arena…</h3>
            <p>Finding people who vibe with you.</p>
          </div>
        ) : error ? (
          <div className="empty-state empty-state-lg">
            <h3>Could not load matches.</h3>
            <p>{error}</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="empty-state empty-state-lg">
            <h3>No vibe matches yet.</h3>
            <p>
              {myInterestCount === 0
                ? "Add some interests to your profile first."
                : "No one shares your interests right now. Check back soon."}
            </p>
            <div className="empty-actions">
              <Button to="/profile" variant="primary">
                Add interests
              </Button>
            </div>
          </div>
        ) : (
          <div className="vibe-grid">
            {matches.map(({ user: p, score, shared }) => {
              const meta = scoreMeta(score);
              const following = isFollowing(p.id);
              const totalShared =
                (shared.music?.length || 0) +
                (shared.gaming?.length || 0) +
                (shared.coding?.length || 0) +
                (shared.movies?.length || 0);

              return (
                <article key={p.id} className={`vibe-card tone-${meta.tone}`}>
                  <div className="vibe-card-glow" aria-hidden="true" />

                  <header className="vibe-head">
                    <Avatar
                      src={p.avatar}
                      initials={p.initials}
                      alt={p.name}
                      size="lg"
                      shape="square"
                    />
                    <div className="vibe-head-body">
                      <h3>{p.name}</h3>
                      <p>
                        @{p.username} · Lv. {p.level ?? 1}
                      </p>
                      <OnlineBadge user={p} size="inline" />
                    </div>
                    <div className="vibe-score">
                      <span className="vibe-score-num">{score}%</span>
                      <span className="vibe-score-label">{meta.label}</span>
                    </div>
                  </header>

                  {/* ---------- Score bar ---------- */}
                  <div className="vibe-bar" aria-hidden="true">
                    <div style={{ width: `${score}%` }} />
                  </div>

                  {/* ---------- Shared interests ---------- */}
                  {totalShared > 0 && (
                    <div className="vibe-shared">
                      {Object.entries(CATEGORY_META).map(([key, catMeta]) => {
                        const items = shared[key] || [];
                        if (!items.length) return null;
                        return (
                          <div key={key} className="vibe-shared-group">
                            <span className="vibe-shared-label">
                              <span aria-hidden="true">{catMeta.icon}</span>{" "}
                              {catMeta.label}
                            </span>
                            <div className="vibe-shared-chips">
                              {items.slice(0, 4).map((item) => (
                                <span key={item} className="vibe-chip">
                                  {item}
                                </span>
                              ))}
                              {items.length > 4 && (
                                <span className="vibe-chip vibe-chip-more">
                                  +{items.length - 4}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* ---------- Actions ---------- */}
                  <footer className="vibe-actions">
                    <button
                      type="button"
                      className={`follow-btn ${following ? "following" : ""}`}
                      onClick={() => handleFollow(p)}
                    >
                      {following ? "Following" : "Follow"}
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/profile?user=${p.id}`)}
                    >
                      Profile
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/create?opponent=${p.id}`)}
                    >
                      Challenge
                    </Button>
                  </footer>
                </article>
              );
            })}
          </div>
        )}

        {/* ---------- Disclaimer ---------- */}
        <p className="vibe-disclaimer">
          💡 Score is based on shared interest selections only — not a claim
          about personality or compatibility.
        </p>
      </section>
    </div>
  );
}

export default VibeMatch;