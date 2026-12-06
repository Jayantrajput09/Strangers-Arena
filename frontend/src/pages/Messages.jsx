import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import OnlineBadge from "../components/OnlineBadge";
import { useChat } from "../context/ChatContext";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useToast } from "../context/ToastContext";
import { useTheme } from "../context/ThemeContext";

const QUICK_REACTIONS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dateLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString();
}

/* ---------- New chat modal ---------- */
function NewChatModal({ onClose, onOpen }) {
  const { allUsers, canDM } = useSocial();
  const { hasConversationWith } = useChat();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    return allUsers
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allUsers, q]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <span className="eyebrow">NEW CONVERSATION</span>
            <h2 className="modal-title" style={{ marginTop: 4 }}>
              Choose a player
            </h2>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <input
          className="new-chat-search"
          type="search"
          placeholder="Search by name or @username…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />

        {results.length === 0 ? (
          <div className="empty-state small">
            <h3>No players found.</h3>
          </div>
        ) : (
          <ul className="new-chat-list">
            {results.map((u) => {
              const allowed = canDM(u.id);
              const alreadyOpen = hasConversationWith(u.id);
              const disabled = !allowed && !alreadyOpen;

              return (
                <li key={u.id}>
                  <button
                    type="button"
                    className={`new-chat-row ${disabled ? "disabled" : ""}`}
                    onClick={() => !disabled && onOpen(u)}
                    disabled={disabled}
                  >
                    <Avatar
                      src={u.avatar}
                      initials={u.initials}
                      alt={u.name}
                      size="sm"
                      shape="square"
                    />
                    <div className="new-chat-body">
                      <strong>{u.name}</strong>
                      <span>@{u.username}</span>
                    </div>
                    <OnlineBadge user={u} size="dot" />
                    {disabled ? (
                      <span className="new-chat-lock">🔒 DMs off</span>
                    ) : alreadyOpen ? (
                      <span className="new-chat-open">Open →</span>
                    ) : (
                      <span className="new-chat-send">Start →</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Message bubble with reactions ---------- */
function MessageBubble({
  msg,
  isMine,
  currentUserId,
  onReact,
  onOpenReactionPicker,
  isPickerOpen,
}) {
  const grouped = useMemo(() => {
    const map = new Map();
    for (const r of msg.reactions || []) {
      const entry = map.get(r.emoji) || {
        emoji: r.emoji,
        count: 0,
        mine: false,
      };
      entry.count += 1;
      if (String(r.user) === String(currentUserId)) entry.mine = true;
      map.set(r.emoji, entry);
    }
    return Array.from(map.values());
  }, [msg.reactions, currentUserId]);

  const longPressTimer = useRef(null);

  const handlePointerDown = (e) => {
    if (e.pointerType !== "touch") return;
    longPressTimer.current = setTimeout(() => {
      onOpenReactionPicker(msg.id);
    }, 500);
  };

  const handlePointerUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <div className={`bubble-row ${isMine ? "mine" : "theirs"}`}>
      <div className="bubble-wrap">
        <div
          className="bubble"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onMouseEnter={() => onOpenReactionPicker(msg.id)}
          onMouseLeave={() => onOpenReactionPicker(null)}
        >
          <p>{msg.text}</p>
          <span className="bubble-time">{formatTime(msg.createdAt)}</span>
        </div>

        {grouped.length > 0 && (
          <div className={`bubble-reactions ${isMine ? "mine" : ""}`}>
            {grouped.map((r) => (
              <button
                key={r.emoji}
                type="button"
                className={`reaction-chip ${r.mine ? "mine" : ""}`}
                onClick={() => onReact(msg.id, r.emoji)}
              >
                <span className="reaction-emoji">{r.emoji}</span>
                {r.count > 1 && (
                  <span className="reaction-count">{r.count}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {isPickerOpen && (
          <div
            className={`reaction-picker ${isMine ? "mine" : "theirs"}`}
            onMouseLeave={() => onOpenReactionPicker(null)}
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="reaction-pick-btn"
                onClick={() => {
                  onReact(msg.id, emoji);
                  onOpenReactionPicker(null);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Main ---------- */
function Messages() {
  const { user } = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [params, setParams] = useSearchParams();
  const {
    conversations,
    ensureConversation,
    sendMessage,
    markRead,
    reactToMessage,
  } = useChat();

  const selectedOtherId = params.get("with");
  const activeConversation = useMemo(
    () => conversations.find((c) => c.otherId === selectedOtherId) ?? null,
    [conversations, selectedOtherId],
  );

  const [draft, setDraft] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [reactionPickerFor, setReactionPickerFor] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages.length, activeConversation?.id]);

  useEffect(() => {
    if (activeConversation && activeConversation.unread > 0) {
      markRead(activeConversation.id);
    }
  }, [activeConversation, markRead]);

  const openConversation = (otherId) => {
    const next = new URLSearchParams(params);
    next.set("with", otherId);
    setParams(next, { replace: true });
  };

  const closeConversation = () => {
    const next = new URLSearchParams(params);
    next.delete("with");
    setParams(next, { replace: true });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!activeConversation) return;
    const text = draft.trim();
    if (!text) return;
    sendMessage(activeConversation.id, text);
    setDraft("");
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  };

  const handleNewChatOpen = async (person) => {
    try {
      await ensureConversation({
        id: person.id,
        name: person.name,
        initials: person.initials,
        avatar: person.avatar,
        username: person.username,
      });
      setNewChatOpen(false);
      openConversation(person.id);
      toast.success(`Chat with ${person.name} opened.`);
    } catch (err) {
      toast.error(err.message || "Could not open chat.");
    }
  };

  const handleReact = (messageId, emoji) => {
    reactToMessage(messageId, emoji);
  };

  const messageGroups = useMemo(() => {
    if (!activeConversation) return [];
    const groups = [];
    let currentLabel = null;
    for (const msg of activeConversation.messages) {
      const label = dateLabel(msg.createdAt);
      if (label !== currentLabel) {
        groups.push({ type: "date", label, id: `d_${label}_${msg.id}` });
        currentLabel = label;
      }
      groups.push({ type: "message", msg, id: msg.id });
    }
    return groups;
  }, [activeConversation]);

  return (
    <div className="messages-standalone">
      {/* ---------- Own Top Bar ---------- */}
      <header className="messages-topbar">
  <button
    type="button"
    className="messages-back"
    onClick={() => navigate(-1)}
    aria-label="Back"
    title="Back"
  >
    ←
  </button>

  <h1 className="messages-title">
    {activeConversation
      ? activeConversation.other?.name || "Chat"
      : "Messages"}
  </h1>

  <div className="messages-topbar-actions">
    <button
      type="button"
      className="messages-icon-btn"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>

    <button
      type="button"
      className="messages-icon-btn primary"
      onClick={() => setNewChatOpen(true)}
      aria-label="New conversation"
      title="New conversation"
    >
      +
    </button>
  </div>
</header>

      {/* ---------- Body ---------- */}
      <div className="messages-body">
        <aside
          className={`conversations-pane ${
            activeConversation ? "hidden-mobile" : ""
          }`}
        >
          <div className="conversations-head">
            <h2>Inbox</h2>
            <p>Realtime chat. Long-press a message to react.</p>
          </div>

          {conversations.length === 0 ? (
            <div className="empty-state small">
              <h3>No conversations yet.</h3>
              <p>Tap + to start one.</p>
            </div>
          ) : (
            <ul className="conversations-list">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <button
                    type="button"
                    className={`conversation-row ${
                      conv.otherId === selectedOtherId ? "active" : ""
                    }`}
                    onClick={() => openConversation(conv.otherId)}
                  >
                    <div className="conversation-avatar-wrap">
                      <Avatar
                        src={conv.other?.avatar}
                        initials={conv.other?.initials}
                        alt={conv.other?.name}
                        size="sm"
                        shape="square"
                      />
                      <OnlineBadge user={conv.other} size="dot" />
                    </div>

                    <div className="conversation-body">
                      <strong>{conv.other?.name || "Unknown"}</strong>
                      <span>
                        {conv.lastMessage
                          ? `${
                              conv.lastMessage.fromId === user?.id
                                ? "You: "
                                : ""
                            }${conv.lastMessage.text}`
                          : "Say hi 👋"}
                      </span>
                    </div>

                    <div className="conversation-meta">
                      <span className="conversation-time">
                        {timeAgo(conv.lastMessageAt)}
                      </span>
                      {conv.unread > 0 && (
                        <span className="unread-badge">
                          {conv.unread > 9 ? "9+" : conv.unread}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div
          className={`chat-pane ${
            activeConversation ? "visible-mobile" : "hidden-mobile"
          }`}
        >
          {!activeConversation ? (
            <div className="chat-empty">
              <span aria-hidden="true">💬</span>
              <h3>Select a conversation</h3>
              <p>Or start a new one — tap + in the top right.</p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setNewChatOpen(true)}
              >
                Start a new chat
              </Button>
            </div>
          ) : (
            <>
              <header className="chat-head">
                <button
                  type="button"
                  className="chat-back"
                  onClick={closeConversation}
                  aria-label="Back"
                >
                  ←
                </button>

                <div className="conversation-avatar-wrap">
                  <Avatar
                    src={activeConversation.other?.avatar}
                    initials={activeConversation.other?.initials}
                    alt={activeConversation.other?.name}
                    size="sm"
                    shape="square"
                  />
                  <OnlineBadge user={activeConversation.other} size="dot" />
                </div>

                <div className="chat-head-body">
                  <strong>{activeConversation.other?.name}</strong>
                  <OnlineBadge
                    user={activeConversation.other}
                    size="inline"
                  />
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    navigate(`/profile?user=${activeConversation.otherId}`)
                  }
                >
                  Profile
                </Button>
              </header>

              <div
                className="chat-messages"
                ref={scrollRef}
                onClick={(e) => {
                  if (
                    reactionPickerFor &&
                    !e.target.closest(".bubble") &&
                    !e.target.closest(".reaction-picker")
                  ) {
                    setReactionPickerFor(null);
                  }
                }}
              >
                {activeConversation.messages.length === 0 ? (
                  <div className="chat-system">
                    <p>
                      🔓 Chat opened. Say hi and coordinate your challenge.
                    </p>
                  </div>
                ) : (
                  messageGroups.map((item) => {
                    if (item.type === "date") {
                      return (
                        <div key={item.id} className="chat-date-sep">
                          <span>{item.label}</span>
                        </div>
                      );
                    }
                    const msg = item.msg;
                    return (
                      <MessageBubble
                        key={msg.id}
                        msg={msg}
                        isMine={msg.fromId === user?.id}
                        currentUserId={user?.id}
                        onReact={handleReact}
                        onOpenReactionPicker={setReactionPickerFor}
                        isPickerOpen={reactionPickerFor === msg.id}
                      />
                    );
                  })
                )}
              </div>

              <form className="chat-input-row" onSubmit={handleSend}>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${
                    activeConversation.other?.name || ""
                  }…`}
                  maxLength={1000}
                  autoComplete="off"
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!draft.trim()}
                >
                  Send
                </Button>
              </form>
            </>
          )}
        </div>
      </div>

      {newChatOpen && (
        <NewChatModal
          onClose={() => setNewChatOpen(false)}
          onOpen={handleNewChatOpen}
        />
      )}
    </div>
  );
}

export default Messages;