import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import OnlineBadge from "../components/OnlineBadge";
import { api } from "../lib/api";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useChat } from "../context/ChatContext";
import { useToast } from "../context/ToastContext";

function Roulette() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useUser();
  const { isFollowing, toggleFollow, canDM } = useSocial();
  const { ensureConversation, hasConversationWith } = useChat();

  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]); // seen ids this session
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState(null);

  const spinLockRef = useRef(false);

  const spin = useCallback(async () => {
    if (spinLockRef.current) return;
    spinLockRef.current = true;
    setSpinning(true);
    setError(null);

    try {
      const exclude = history.slice(-20).join(",");
      const qs = exclude ? `?exclude=${encodeURIComponent(exclude)}` : "";
      const { user: next } = await api.get(`/api/users/roulette${qs}`);

      /* Fake a short spin delay so it feels like roulette */
      await new Promise((r) => setTimeout(r, 700));

      setCurrent(next);
      setHistory((h) => [...h, next.id]);
    } catch (e) {
      setError(e.message || "No strangers left in the arena.");
      setCurrent(null);
    } finally {
      setSpinning(false);
      spinLockRef.current = false;
    }
  }, [history]);

  /* First spin on mount */
  useEffect(() => {
    spin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFollow = () => {
    if (!current) return;
    const wasFollowing = isFollowing(current.id);
    toggleFollow(current.id);
    toast.success(
      wasFollowing ? `Unfollowed ${current.name}` : `Following ${current.name}`,
    );
  };

  const handleMessage = async () => {
    if (!current) return;
    if (!canDM(current.id)) {
      toast.error(
        `${current.name} only allows DMs from followers. Follow them first.`,
      );
      return;
    }
    if (!hasConversationWith(current.id)) {
      await ensureConversation({
        id: current.id,
        name: current.name,
        initials: current.initials,
        avatar: current.avatar,
        username: current.username,
      });
    }
    navigate(`/messages?with=${current.id}`);
  };

  const following = current ? isFollowing(current.id) : false;
  const canMessage = current ? canDM(current.id) : false;

  return (
    <div className="page roulette-page">
      <section className="section roulette-section">
        {/* ---------- Header ---------- */}
        <div className="roulette-header">
          <span className="roulette-badge">
            <span className="roulette-dot" aria-hidden="true" />
            STRANGER ROULETTE
          </span>
          <h1 className="roulette-title">
            Meet a random stranger.
          </h1>
          <p className="roulette-sub">
            Tap spin to discover someone new. Skip if they're not your vibe —
            next stranger is one tap away.
          </p>
        </div>

        {/* ---------- Card ---------- */}
        <div className="roulette-stage">
          {spinning ? (
            <div className="roulette-spinner" aria-live="polite">
              <div className="roulette-orb" aria-hidden="true" />
              <p>Finding a stranger…</p>
            </div>
          ) : error ? (
            <div className="roulette-empty">
              <span aria-hidden="true">🎲</span>
              <h3>{error}</h3>
              <p>You've seen everyone recently. Try again in a bit.</p>
              <Button variant="primary" onClick={spin}>
                Spin again
              </Button>
            </div>
          ) : current ? (
            <article className="roulette-card">
              <div className="roulette-card-glow" aria-hidden="true" />

              <div className="roulette-card-inner">
                <header className="roulette-card-head">
                  <Avatar
                    src={current.avatar}
                    initials={current.initials}
                    alt={current.name}
                    size="xl"
                    shape="square"
                  />
                  <div className="roulette-card-id">
                    <h2>{current.name}</h2>
                    <p>
                      @{current.username} · {current.title}
                    </p>
                    <OnlineBadge user={current} size="inline" />
                  </div>
                  <div className="roulette-level">
                    <span>LV</span>
                    <strong>{current.level ?? 1}</strong>
                  </div>
                </header>

                {current.bio && (
                  <p className="roulette-bio">{current.bio}</p>
                )}

                {(current.skills || []).length > 0 && (
                  <div className="roulette-skills">
                    {current.skills.slice(0, 4).map((s) => (
                      <span key={s.name}>
                        {s.name} · Lv.{s.level}
                      </span>
                    ))}
                  </div>
                )}

                <div className="roulette-stats">
                  <div>
                    <strong>{(current.xp ?? 0).toLocaleString()}</strong>
                    <span>XP</span>
                  </div>
                  <div>
                    <strong>{current.reputation ?? 0}</strong>
                    <span>Rep</span>
                  </div>
                  <div>
                    <strong>{current.streak ?? 0}d</strong>
                    <span>Streak</span>
                  </div>
                </div>
              </div>
            </article>
          ) : (
            <div className="roulette-empty">
              <span aria-hidden="true">🎲</span>
              <h3>Roll to meet a stranger</h3>
              <p>Click spin below to start.</p>
            </div>
          )}
        </div>

        {/* ---------- Action bar ---------- */}
        <div className="roulette-actions">
          <button
            type="button"
            className="roulette-action skip"
            onClick={spin}
            disabled={spinning}
            title="Skip to next stranger"
            aria-label="Skip"
          >
            ✕
          </button>

          {current && (
            <>
              <button
                type="button"
                className={`roulette-action follow ${following ? "active" : ""}`}
                onClick={handleFollow}
                title={following ? "Unfollow" : "Follow"}
                aria-label="Follow"
              >
                {following ? "✓" : "＋"}
              </button>

              <button
                type="button"
                className={`roulette-action message ${
                  !canMessage ? "disabled" : ""
                }`}
                onClick={handleMessage}
                title={canMessage ? "Message" : "DMs are followers-only"}
                aria-label="Message"
              >
                💬
              </button>

              <button
                type="button"
                className="roulette-action challenge"
                onClick={() => navigate(`/create?opponent=${current.id}`)}
                title="Challenge"
                aria-label="Challenge"
              >
                ⚔️
              </button>

              <button
                type="button"
                className="roulette-action profile"
                onClick={() => navigate(`/profile?user=${current.id}`)}
                title="View profile"
                aria-label="Profile"
              >
                👤
              </button>
            </>
          )}
        </div>

        {/* ---------- Session counter ---------- */}
        <p className="roulette-counter">
          {history.length === 0
            ? "You haven't spun yet."
            : `You've met ${history.length} stranger${
                history.length === 1 ? "" : "s"
              } this session.`}
        </p>
      </section>
    </div>
  );
}

export default Roulette;