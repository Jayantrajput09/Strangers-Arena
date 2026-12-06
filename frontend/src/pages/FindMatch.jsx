import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import { useLocation as useGeoLocation } from "../context/LocationContext";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useChat } from "../context/ChatContext";
import { useChallenges } from "../context/ChallengesContext";
import { useToast } from "../context/ToastContext";
import { TASK_TEMPLATES, matchScore, getTemplateById } from "../data/mockData";

/* ------------------------------------------------------------------
   Helpers
------------------------------------------------------------------ */

/**
 * Deterministic pseudo-distance from a user id.
 * Ensures the "distance" for each real user is stable across renders
 * without needing to store lat/lng for every account.
 */
function pseudoDistanceKm(userId) {
  if (!userId) return 100;
  let h = 0;
  for (let i = 0; i < userId.length; i++) {
    h = (h * 31 + userId.charCodeAt(i)) | 0;
  }
  return 1 + (Math.abs(h) % 149); // 1–150 km
}

function formatDistance(km) {
  if (km == null) return "—";
  if (km < 1) return "nearby";
  return `~${km} km away`;
}

/* ------------------------------------------------------------------
   Component
------------------------------------------------------------------ */

function FindMatch() {
  const navigate = useNavigate();
  const toast = useToast();

  const { user } = useUser();
  const { allUsers, isFollowing, toggleFollow } = useSocial();
  const { coords, status, error, usingDemo, request, useDemoLocation } =
    useGeoLocation();
  const { ensureConversation, hasConversationWith } = useChat();
  const { addChallenge } = useChallenges();

  const [radius, setRadius] = useState(150);
  const [targetPerson, setTargetPerson] = useState(null);
  const [templateId, setTemplateId] = useState(TASK_TEMPLATES[0].id);
  const [sending, setSending] = useState(false);

  /* ---------- Ranked players ---------- */
  const ranked = useMemo(() => {
    const withDistance = allUsers.map((p) => {
      const distance = pseudoDistanceKm(p.id);
      return { ...p, distance, matchScore: matchScore(user, p) };
    });

    return withDistance
      .filter((p) => p.distance <= radius)
      .sort((a, b) => {
        /* Best match first, then closest */
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        return a.distance - b.distance;
      });
  }, [allUsers, radius, user]);

  /* ---------- Actions ---------- */

  const handleChallenge = (person) => {
    navigate(`/create?opponent=${person.id}`);
  };

  const handleFollow = (person) => {
    const wasFollowing = isFollowing(person.id);
    toggleFollow(person.id);
    toast.success(
      wasFollowing ? `Unfollowed ${person.name}` : `Following ${person.name}`,
    );
  };

  const handleMessage = (person) => {
    if (!hasConversationWith(person.id)) {
      ensureConversation({
        id: person.id,
        name: person.name,
        initials: person.initials,
        avatar: person.avatar,
        username: person.username,
      });
    }
    navigate(`/messages?with=${person.id}`);
  };

  const openQuickTask = (person) => {
    setTargetPerson(person);
    setTemplateId(TASK_TEMPLATES[0].id);
  };

  const closeQuickTask = () => {
    if (sending) return;
    setTargetPerson(null);
  };

  const sendQuickTask = () => {
    if (!targetPerson) return;
    const template = getTemplateById(templateId);
    if (!template) return;

    setSending(true);

    const challenge = {
      id: `req_${Date.now()}`,
      direction: "outgoing",
      status: "pending",
      fromId: user.id,
      fromName: user.name,
      toId: targetPerson.id,
      toName: targetPerson.name,
      skill: template.skill,
      difficulty: template.difficulty,
      xp: template.xp,
      title: template.title,
      description: template.description,
      timeLimit: template.timeLimit,
      createdAt: new Date().toISOString(),
    };

    window.setTimeout(() => {
      addChallenge(challenge);

      /* Demo: simulate the recipient accepting so chat can unlock.
         In a real deployment with a backend, this comes from the
         other user's browser. */
      window.setTimeout(() => {
        ensureConversation({
          id: targetPerson.id,
          name: targetPerson.name,
          initials: targetPerson.initials,
          avatar: targetPerson.avatar,
          username: targetPerson.username,
        });
        toast.success(`${targetPerson.name} accepted! Chat unlocked.`, {
          duration: 4000,
        });
      }, 3500);

      setSending(false);
      setTargetPerson(null);
      toast.success(`Request sent to ${targetPerson.name}.`);
    }, 400);
  };

  /* ---------- Render ---------- */

  return (
    <div className="page">
      <section className="section">
        <SectionHeading
          eyebrow="FIND YOUR MATCH"
          title="Players near you."
          description="We sort real players by match score and distance. Tap to challenge, follow, or message."
        />

        {/* ---------- Location banner ---------- */}
        <div className="location-banner">
          <div className="location-info">
            <span className="location-dot" />
            {status === "granted" && coords && (
              <span>
                Location active · {coords.lat.toFixed(3)},{" "}
                {coords.lng.toFixed(3)}
                {usingDemo ? " (demo)" : ""}
              </span>
            )}
            {status === "loading" && <span>Getting your location…</span>}
            {status === "idle" && (
              <span>Enable location to sort players by distance.</span>
            )}
            {status === "denied" && (
              <span className="location-error">{error}</span>
            )}
          </div>

          <div className="location-actions">
            {status !== "granted" && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={request}
                  disabled={status === "loading"}
                >
                  {status === "loading" ? "Locating…" : "Enable location"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={useDemoLocation}
                >
                  Use demo location
                </Button>
              </>
            )}
            {status === "granted" && (
              <Button variant="secondary" size="sm" onClick={request}>
                Refresh
              </Button>
            )}
          </div>
        </div>

        {/* ---------- Filters ---------- */}
        <div className="findmatch-filters">
          <label className="range-field">
            <span>Radius: {radius} km</span>
            <input
              type="range"
              min="5"
              max="200"
              step="5"
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
            />
          </label>

          <span className="findmatch-count">
            {ranked.length} player{ranked.length === 1 ? "" : "s"} found
          </span>
        </div>

        {/* ---------- Results ---------- */}
        {ranked.length === 0 ? (
          <div className="empty-state empty-state-lg">
            <h3>No players within {radius} km</h3>
            <p>Widen the radius to see more challengers.</p>
          </div>
        ) : (
          <div className="nearby-grid">
            {ranked.map((p) => {
              const chatUnlocked = hasConversationWith(p.id);
              const following = isFollowing(p.id);
              return (
                <article key={p.id} className="nearby-card">
                  <header className="nearby-header">
                    <Avatar
                      src={p.avatar}
                      initials={p.initials}
                      alt={p.name}
                      size="lg"
                      shape="square"
                    />
                    <div className="nearby-body">
                      <div className="nearby-title-row">
                        <h3>{p.name}</h3>
                      </div>
                      <p>
                        @{p.username} · {p.title}
                      </p>
                      <div className="nearby-badges">
                        <span className="badge-level">Lv. {p.level ?? 1}</span>
                        <span className="badge-distance">
                          📍 {formatDistance(p.distance)}
                        </span>
                        <span className="badge-match">
                          Match {p.matchScore}%
                        </span>
                      </div>
                    </div>
                  </header>

                  {(p.skills || []).length > 0 && (
                    <div className="nearby-skills">
                      {p.skills.slice(0, 3).map((s) => (
                        <span key={s.name}>
                          {s.name} · Lv.{s.level}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="nearby-actions">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => openQuickTask(p)}
                    >
                      Give task
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleChallenge(p)}
                    >
                      Custom
                    </Button>

                    <button
                      type="button"
                      className={`follow-btn ${following ? "following" : ""}`}
                      onClick={() => handleFollow(p)}
                    >
                      {following ? "Following" : "Follow"}
                    </button>

                    {chatUnlocked ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleMessage(p)}
                      >
                        💬 Chat
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          toast.info(
                            "Chat unlocks after a challenge is accepted.",
                          )
                        }
                      >
                        🔒 Chat
                      </Button>
                    )}

                    <Link
                      to={`/profile?user=${p.id}`}
                      className="btn btn-ghost btn-sm"
                    >
                      Profile
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- Quick task modal ---------- */}
      {targetPerson && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={closeQuickTask}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <header className="modal-head">
              <div className="modal-target">
                <Avatar
                  src={targetPerson.avatar}
                  initials={targetPerson.initials}
                  alt={targetPerson.name}
                  size="sm"
                  shape="square"
                />
                <div>
                  <span className="eyebrow">SENDING TASK TO</span>
                  <strong>{targetPerson.name}</strong>
                </div>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={closeQuickTask}
                aria-label="Close"
              >
                ×
              </button>
            </header>

            <h2 className="modal-title">Pick a quick challenge</h2>
            <p className="modal-sub">
              They'll get a request. Once they accept, chat unlocks.
            </p>

            <ul className="template-list">
              {TASK_TEMPLATES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={`template-row ${
                      t.id === templateId ? "active" : ""
                    }`}
                    onClick={() => setTemplateId(t.id)}
                  >
                    <div>
                      <strong>{t.title}</strong>
                      <span>
                        {t.skill} · {t.difficulty} · ⚡ {t.xp} XP · ⏱{" "}
                        {t.timeLimit}
                      </span>
                    </div>
                    <span className="template-check">
                      {t.id === templateId ? "✓" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="modal-actions">
              <Button
                variant="ghost"
                onClick={closeQuickTask}
                disabled={sending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={sendQuickTask}
                disabled={sending}
              >
                {sending ? "Sending…" : "Send request →"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FindMatch;