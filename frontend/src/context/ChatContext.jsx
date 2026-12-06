import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { api } from "../lib/api";
import { getSocket } from "../lib/socket";
import { useAuth } from "./AuthContext";
import { useSocial } from "./SocialContext";

const ChatContext = createContext(null);

function normalizeReactions(list) {
  return (list || []).map((r) => ({
    user: String(r.user?._id || r.user),
    emoji: r.emoji,
  }));
}

function normalizeMessage(m, conversationId) {
  return {
    id: String(m._id || m.id),
    conversationId: String(m.conversation || conversationId),
    fromId: String(m.sender?._id || m.sender || m.fromId),
    text: m.text,
    readBy: (m.readBy || []).map(String),
    reactions: normalizeReactions(m.reactions),
    createdAt: m.createdAt,
  };
}

export function ChatProvider({ children }) {
  const { currentUser } = useAuth();
  const { userById } = useSocial();
  const [rawConversations, setRawConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentUser) {
      setRawConversations([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { conversations } = await api.get("/api/conversations");
      setRawConversations(conversations);
    } catch (err) {
      console.error("loadConversations", err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    load();
  }, [load]);

  /* ---------- Socket handlers ---------- */
  useEffect(() => {
    if (!currentUser) return;
    const sock = getSocket();
    if (!sock) return;

    const onNewMessage = ({ conversationId, message }) => {
      const normalized = normalizeMessage(message, conversationId);

      setRawConversations((list) => {
        const exists = list.some(
          (c) => String(c.id) === String(conversationId),
        );
        if (!exists) {
          load();
          return list;
        }
        return list.map((c) =>
          String(c.id) === String(conversationId)
            ? {
                ...c,
                messages: [...(c.messages || []), normalized],
                lastMessageAt: normalized.createdAt,
              }
            : c,
        );
      });
    };

    const onRead = ({ conversationId, readerId }) => {
      setRawConversations((list) =>
        list.map((c) =>
          String(c.id) === String(conversationId)
            ? {
                ...c,
                messages: (c.messages || []).map((m) => {
                  const fromId = String(m.sender || m.fromId);
                  return fromId !== String(readerId)
                    ? m
                    : {
                        ...m,
                        readBy: Array.from(
                          new Set([...(m.readBy || []).map(String), readerId]),
                        ),
                      };
                }),
              }
            : c,
        ),
      );
    };

    const onReaction = ({ conversationId, messageId, reactions }) => {
      setRawConversations((list) =>
        list.map((c) =>
          String(c.id) === String(conversationId)
            ? {
                ...c,
                messages: (c.messages || []).map((m) => {
                  const id = String(m._id || m.id);
                  return id !== String(messageId)
                    ? m
                    : { ...m, reactions: normalizeReactions(reactions) };
                }),
              }
            : c,
        ),
      );
    };

    sock.on("message:new", onNewMessage);
    sock.on("message:read", onRead);
    sock.on("message:reaction", onReaction);

    return () => {
      sock.off("message:new", onNewMessage);
      sock.off("message:read", onRead);
      sock.off("message:reaction", onReaction);
    };
  }, [currentUser, load]);

  /* ---------- Enriched conversations ---------- */
  const conversations = useMemo(() => {
    if (!currentUser) return [];

    return rawConversations
      .map((c) => {
        const otherParticipant = (c.participants || []).find(
          (p) => p.id !== currentUser.id,
        );
        const otherId = otherParticipant?.id;
        const live = userById(otherId);
        const other = live
          ? {
              id: live.id,
              name: live.name,
              initials: live.initials,
              avatar: live.avatar,
              username: live.username,
              isOnline: live.isOnline,
              lastSeenAt: live.lastSeenAt,
            }
          : otherParticipant
            ? {
                id: otherParticipant.id,
                name: otherParticipant.name,
                initials: otherParticipant.initials,
                avatar: otherParticipant.avatar,
                username: otherParticipant.username,
                isOnline: otherParticipant.isOnline,
                lastSeenAt: otherParticipant.lastSeenAt,
              }
            : null;

        const messages = (c.messages || []).map((m) =>
          normalizeMessage(m, c.id),
        );

        const unread = messages.filter(
          (m) =>
            m.fromId !== currentUser.id &&
            !(m.readBy || []).includes(currentUser.id),
        ).length;

        return {
          id: c.id,
          otherId,
          other,
          messages,
          lastMessage: messages[messages.length - 1] || null,
          lastMessageAt:
            messages[messages.length - 1]?.createdAt ||
            c.lastMessageAt ||
            c.createdAt,
          unread,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime(),
      );
  }, [rawConversations, currentUser, userById]);

  const totalUnread = useMemo(
    () => conversations.reduce((s, c) => s + (c.unread || 0), 0),
    [conversations],
  );

  const ensureConversation = useCallback(async (other) => {
    if (!other?.id) return null;
    try {
      const { conversation } = await api.post("/api/conversations", {
        otherUserId: other.id,
      });
      setRawConversations((list) => {
        const exists = list.some(
          (c) => String(c.id) === String(conversation.id),
        );
        return exists ? list : [conversation, ...list];
      });
      return conversation.id;
    } catch (err) {
      console.error("ensureConversation", err);
      throw err;
    }
  }, []);

  const sendMessage = useCallback(async (conversationId, text) => {
    await api.post(`/api/conversations/${conversationId}/messages`, { text });
  }, []);

  const markRead = useCallback(
    async (conversationId) => {
      try {
        await api.post(`/api/conversations/${conversationId}/read`);
      } catch (err) {
        console.error("markRead", err);
        return;
      }
      setRawConversations((list) =>
        list.map((c) =>
          String(c.id) === String(conversationId)
            ? {
                ...c,
                messages: (c.messages || []).map((m) => {
                  const fromId = String(m.sender || m.fromId);
                  return fromId !== currentUser.id
                    ? {
                        ...m,
                        readBy: Array.from(
                          new Set([
                            ...(m.readBy || []).map(String),
                            currentUser.id,
                          ]),
                        ),
                      }
                    : m;
                }),
              }
            : c,
        ),
      );
    },
    [currentUser],
  );

  /* ---------- React to message ---------- */
  const reactToMessage = useCallback(
    async (messageId, emoji) => {
      /* Optimistic update */
      setRawConversations((list) =>
        list.map((c) => ({
          ...c,
          messages: (c.messages || []).map((m) => {
            const id = String(m._id || m.id);
            if (id !== String(messageId)) return m;

            const current = normalizeReactions(m.reactions);
            const mineIdx = current.findIndex(
              (r) => String(r.user) === String(currentUser.id),
            );
            const mine = mineIdx !== -1 ? current[mineIdx] : null;

            let next;
            if (mine && mine.emoji === emoji) {
              next = current.filter(
                (r) => String(r.user) !== String(currentUser.id),
              );
            } else if (mine) {
              next = current.map((r) =>
                String(r.user) === String(currentUser.id)
                  ? { ...r, emoji }
                  : r,
              );
            } else {
              next = [
                ...current,
                { user: String(currentUser.id), emoji },
              ];
            }
            return { ...m, reactions: next };
          }),
        })),
      );

      try {
        await api.post(`/api/messages/${messageId}/react`, { emoji });
      } catch (err) {
        console.error("reactToMessage", err);
        /* Rollback on failure */
        load();
      }
    },
    [currentUser, load],
  );

  const getConversationWith = useCallback(
    (otherId) => conversations.find((c) => c.otherId === otherId) ?? null,
    [conversations],
  );

  const hasConversationWith = useCallback(
    (otherId) => conversations.some((c) => c.otherId === otherId),
    [conversations],
  );

  const value = useMemo(
    () => ({
      loading,
      conversations,
      totalUnread,
      ensureConversation,
      sendMessage,
      markRead,
      reactToMessage,
      getConversationWith,
      hasConversationWith,
    }),
    [
      loading,
      conversations,
      totalUnread,
      ensureConversation,
      sendMessage,
      markRead,
      reactToMessage,
      getConversationWith,
      hasConversationWith,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside <ChatProvider>.");
  return ctx;
}