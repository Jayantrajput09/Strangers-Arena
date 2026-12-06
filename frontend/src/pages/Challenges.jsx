import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import { useChallenges } from "../context/ChallengesContext";
import { useUser } from "../context/UserContext";
import { useToast } from "../context/ToastContext";
import { useChat } from "../context/ChatContext";

/* ---------- Helpers ---------- */

function formatTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function initialsFromName(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "??"
  );
}

/* ---------- Component ---------- */

function Challenges() {
  const navigate = useNavigate();
  const toast = useToast();
  const { addXp, updateStats } = useUser();
  const { incoming, outgoing, updateStatus } = useChallenges();
  const { ensureConversation, hasConversationWith } = useChat();

  const pending = useMemo(
    () => incoming.filter((c) => c.status === "pending"),
    [incoming],
  );

  const active = useMemo(
    () => [...incoming, ...outgoing].filter((c) => c.status === "active"),
    [incoming, outgoing],
  );

  const history = useMemo(
    () =>
      [...incoming, ...outgoing]
        .filter((c) => ["completed", "rejected", "expired"].includes(c.status))
        .slice(0, 20),
    [incoming, outgoing],
  );

  /* ---------- Actions ---------- */

  const accept = (challenge) => {
    /* Unlock chat with the sender as soon as we accept. */
    ensureConversation({
      id: challenge.fromId,
      name: challenge.fromName,
      initials: initialsFromName(challenge.fromName),
      avatar: null,
      username: "",
    });

    updateStatus(challenge.id, "active");

    toast.success(
      `Accepted! Chat with ${challenge.fromName} is now unlocked.`,
      { duration: 4000 },
    );
  };

  const reject = (challenge) => {
    updateStatus(challenge.id, "rejected");
    toast.info(`Challenge from ${challenge.fromName} declined.`);
  };

  const complete = (challenge) => {
    updateStatus(challenge.id, "completed", {
      completedAt: new Date().toISOString(),
      outcome: "won",
    });
    addXp(challenge.xp);
    updateStats({ won: 1, solved: 1 });
    toast.success(`You earned ${challenge.xp} XP!`);
  };

  const openChat = (challenge) => {
    const otherId =
      challenge.direction === "incoming"
        ? challenge.fromId
        : challenge.toId;

    const otherName =
      challenge.direction === "incoming"
        ? challenge.fromName
        : challenge.toName;

    /* Make sure the conversation exists even for outgoing accepted ones. */
    if (!hasConversationWith(otherId)) {
      ensureConversation({
        id: otherId,
        name: otherName,
        initials: initialsFromName(otherName),
        avatar: null,
        username: "",
      });
    }

    navigate(`/messages?with=${otherId}`);
  };

  /* ---------- Render ---------- */

  return (
    <div className="page challenges-page">
      <section className="section">
        <SectionHeading
          eyebrow="MY CHALLENGES"
          title="Everything on your plate."
          description="Accept incoming challenges, track active ones, revisit history."
        />

        {/* ---------- Incoming ---------- */}
        <div className="challenge-section">
          <div className="section-row-tight">
            <div>
              <h2>Incoming requests</h2>
              <p className="section-description">
                People who want to test your skills.
              </p>
            </div>
            <span className="challenge-count">{pending.length}</span>
          </div>

          {pending.length ? (
            <div className="request-grid">
              {pending.map((c) => (
                <article key={c.id} className="request-card">
                  <header className="request-header">
                    <div className="request-avatar">
                      {initialsFromName(c.fromName)}
                    </div>
                    <div>
                      <span className="request-label">FROM</span>
                      <h3>{c.fromName}</h3>
                      <p>{formatTime(c.createdAt)}</p>
                    </div>
                  </header>

                  <div className="request-title">
                    <h4>{c.title}</h4>
                    <span>{c.difficulty}</span>
                  </div>

                  <div className="request-meta">
                    <span>{c.skill}</span>
                    <span>⚡ {c.xp} XP</span>
                    <span>⏱ {c.timeLimit}</span>
                  </div>

                  <p className="request-description">{c.description}</p>

                  <div className="request-actions">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => accept(c)}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => reject(c)}
                    >
                      Decline
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="challenge-empty">
              <span aria-hidden="true">📭</span>
              <h3>No pending requests</h3>
              <p>
                When someone challenges you, it'll appear right here.
              </p>
              <Button to="/explore" variant="secondary" size="sm">
                Explore Arena
              </Button>
            </div>
          )}
        </div>

        {/* ---------- Active ---------- */}
        <div className="challenge-section">
          <div className="section-row-tight">
            <div>
              <h2>Active challenges</h2>
              <p className="section-description">
                In progress — finish before the time runs out.
              </p>
            </div>
            <span className="challenge-count">{active.length}</span>
          </div>

          {active.length ? (
            <div className="request-grid">
              {active.map((c) => {
                const otherId =
                  c.direction === "incoming" ? c.fromId : c.toId;
                const otherName =
                  c.direction === "incoming" ? c.fromName : c.toName;
                const chatUnlocked = hasConversationWith(otherId);

                return (
                  <article key={c.id} className="active-challenge-card">
                    <div className="active-top">
                      <span>
                        {c.direction === "incoming"
                          ? `vs ${c.fromName}`
                          : `→ ${c.toName}`}
                      </span>
                      <span className="active-status">● ACTIVE</span>
                    </div>

                    <h3>{c.title}</h3>
                    <p>{c.description}</p>

                    <div className="request-meta">
                      <span>{c.skill}</span>
                      <span>⚡ {c.xp} XP</span>
                      <span>⏱ {c.timeLimit}</span>
                    </div>

                    <div className="request-actions">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/challenge/${c.id}`)}
                      >
                        Open
                      </Button>

                      {chatUnlocked ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openChat(c)}
                        >
                          💬 Chat {otherName.split(" ")[0]}
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openChat(c)}
                        >
                          Unlock chat
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => complete(c)}
                      >
                        Mark complete
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="challenge-empty">
              <span aria-hidden="true">⚔️</span>
              <h3>No active challenges</h3>
              <p>
                Accept an incoming request or create a new one to get started.
              </p>
              <Button to="/create" variant="primary" size="sm">
                Create challenge
              </Button>
            </div>
          )}
        </div>

        {/* ---------- History ---------- */}
        {history.length > 0 && (
          <div className="challenge-section">
            <div className="section-row-tight">
              <div>
                <h2>History</h2>
                <p className="section-description">Past challenges.</p>
              </div>
            </div>

            <ul className="history-list">
              {history.map((c) => {
                const otherId =
                  c.direction === "incoming" ? c.fromId : c.toId;
                const canChat =
                  c.status === "completed" && hasConversationWith(otherId);

                return (
                  <li key={c.id} className="history-item">
                    <div>
                      <strong>{c.title}</strong>
                      <span>
                        {c.direction === "incoming"
                          ? `from ${c.fromName}`
                          : `to ${c.toName}`}{" "}
                        · {formatTime(c.createdAt)}
                      </span>
                    </div>

                    <div className="history-actions">
                      {canChat && (
                        <button
                          type="button"
                          className="link-button"
                          onClick={() => openChat(c)}
                        >
                          💬 Chat
                        </button>
                      )}
                      <span
                        className={
                          c.status === "completed"
                            ? "status-completed"
                            : c.status === "rejected"
                              ? "rejected-status"
                              : "status-expired"
                        }
                      >
                        {c.status}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

export default Challenges;