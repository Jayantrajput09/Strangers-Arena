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
import { getUserInfo, getId } from "../utils/helpers";

const ChallengesContext = createContext(null);

export function ChallengesProvider({ children }) {
  const { currentUser } = useAuth();
  const [rawChallenges, setRawChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentUser) {
      setRawChallenges([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { challenges } = await api.get("/api/challenges");
      setRawChallenges(challenges);
    } catch (err) {
      console.error("loadChallenges", err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!currentUser) return;
    const sock = getSocket();
    if (!sock) return;

    const refresh = () => load();

    sock.on("challenge:new", refresh);
    sock.on("challenge:update", refresh);
    sock.on("challenge:delete", refresh);
    sock.on("challenge:like", refresh);
    sock.on("challenge:submission", refresh);

    return () => {
      sock.off("challenge:new", refresh);
      sock.off("challenge:update", refresh);
      sock.off("challenge:delete", refresh);
      sock.off("challenge:like", refresh);
      sock.off("challenge:submission", refresh);
    };
  }, [currentUser, load]);

  const createChallenge = useCallback(async (data) => {
    const { challenge } = await api.post("/api/challenges", data);
    setRawChallenges((list) => [challenge, ...list]);
    return challenge;
  }, []);

  const addChallenge = createChallenge;

  const updateStatus = useCallback(async (id, status) => {
    const { challenge } = await api.patch(`/api/challenges/${id}`, { status });
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const acceptChallenge = useCallback(
    (id) => updateStatus(id, "active"),
    [updateStatus],
  );
  const rejectChallenge = useCallback(
    (id) => updateStatus(id, "rejected"),
    [updateStatus],
  );
  const completeChallenge = useCallback(
    (id) => updateStatus(id, "completed"),
    [updateStatus],
  );

  const makeChallengePublic = useCallback(async (id, makeItPublic) => {
    const { challenge } = await api.patch(`/api/challenges/${id}/public`, {
      public: makeItPublic,
    });
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const submitSolution = useCallback(async (id, { text, link }) => {
    const { challenge } = await api.post(`/api/challenges/${id}/submit`, {
      text,
      link,
    });
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const reviewSubmission = useCallback(
    async (id, { submissionId, verdict, feedback }) => {
      const { challenge } = await api.post(`/api/challenges/${id}/review`, {
        submissionId,
        verdict,
        feedback,
      });
      setRawChallenges((list) =>
        list.map((c) => (String(c._id) === String(id) ? challenge : c)),
      );
      return challenge;
    },
    [],
  );

  const commentOnChallenge = useCallback(async (id, text) => {
    const { challenge } = await api.post(`/api/challenges/${id}/comment`, {
      text,
    });
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const likeComment = useCallback(async (id, commentId) => {
    const { challenge } = await api.post(
      `/api/challenges/${id}/comments/${commentId}/like`,
    );
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const replyComment = useCallback(async (id, commentId, text) => {
    const { challenge } = await api.post(
      `/api/challenges/${id}/comments/${commentId}/reply`,
      { text },
    );
    setRawChallenges((list) =>
      list.map((c) => (String(c._id) === String(id) ? challenge : c)),
    );
    return challenge;
  }, []);

  const likeReply = useCallback(
    async (id, commentId, replyId) => {
      const { challenge } = await api.post(
        `/api/challenges/${id}/comments/${commentId}/replies/${replyId}/like`,
      );
      setRawChallenges((list) =>
        list.map((c) => (String(c._id) === String(id) ? challenge : c)),
      );
      return challenge;
    },
    [],
  );

  const removeChallenge = useCallback(async (id) => {
    await api.delete(`/api/challenges/${id}`);
    setRawChallenges((list) =>
      list.filter((c) => String(c._id) !== String(id)),
    );
  }, []);

  const toggleLike = useCallback(
    async (id) => {
      const c = rawChallenges.find((x) => String(x._id) === String(id));
      if (!c) return;

      if (c.liked) {
        await api.delete(`/api/challenges/${id}/like`);
        setRawChallenges((list) =>
          list.map((x) =>
            String(x._id) === String(id)
              ? {
                  ...x,
                  liked: false,
                  likeCount: Math.max(0, (x.likeCount || 1) - 1),
                }
              : x,
          ),
        );
      } else {
        await api.post(`/api/challenges/${id}/like`);
        setRawChallenges((list) =>
          list.map((x) =>
            String(x._id) === String(id)
              ? { ...x, liked: true, likeCount: (x.likeCount || 0) + 1 }
              : x,
          ),
        );
      }
    },
    [rawChallenges],
  );

  const hasLiked = useCallback((challenge) => Boolean(challenge?.liked), []);

  /* ---------- Normalize comments ---------- */
  const normalizeComment = (c) => {
    const u = getUserInfo(c.user);
    return {
      id: String(c._id),
      user: u,
      text: c.text,
      createdAt: c.createdAt,
      likes: (c.likes || []).map(String),
      replies: (c.replies || []).map((r) => {
        const ru = getUserInfo(r.user);
        return {
          id: String(r._id),
          user: ru,
          text: r.text,
          createdAt: r.createdAt,
          likes: (r.likes || []).map(String),
        };
      }),
    };
  };

  /* ---------- Normalize submissions ---------- */
  const normalizeSubmission = (s) => ({
    id: String(s._id),
    user: getUserInfo(s.user),
    text: s.text,
    link: s.link,
    status: s.status,
    feedback: s.feedback,
    submittedAt: s.submittedAt,
    reviewedAt: s.reviewedAt,
  });

  /* ---------- Enriched challenges ---------- */
  const enriched = useMemo(
    () =>
      rawChallenges.map((c) => {
        const creator = getUserInfo(c.creator);
        const target = c.targetUser ? getUserInfo(c.targetUser) : null;
        return {
          id: String(c._id),
          _id: c._id,
          creatorId: creator.id,
          creatorName: creator.name,
          creatorUsername: creator.username,
          creatorInitials: creator.initials,
          creatorAvatar: creator.avatar,
          creator, // full normalized object

          targetUserId: target?.id || null,
          targetUserName: target?.name || null,
          targetUserInitials: target?.initials || null,
          targetUserUsername: target?.username || null,
          targetUserAvatar: target?.avatar || null,
          target, // full normalized object (null if not directed)

          title: c.title,
          description: c.description,
          skill: c.skill,
          difficulty: c.difficulty,
          xp: c.xp,
          timeLimit: c.timeLimit,
          isPublic: c.isPublic,
          madePublicByTarget: c.madePublicByTarget,
          status: c.status,
          tags: c.tags || [],
          likeCount: c.likeCount || 0,
          liked: Boolean(c.liked),
          comments: (c.comments || []).map(normalizeComment),
          submissions: (c.submissions || []).map(normalizeSubmission),
          createdAt: c.createdAt,
        };
      }),
    [rawChallenges],
  );

  const publicChallenges = useMemo(
    () => enriched.filter((c) => c.isPublic && c.status !== "pending"),
    [enriched],
  );

  const getByCreator = useCallback(
    (userId) => enriched.filter((c) => c.creatorId === userId),
    [enriched],
  );

  const getReceivedBy = useCallback(
    (userId) => enriched.filter((c) => c.targetUserId === userId),
    [enriched],
  );

  const incoming = useMemo(
    () =>
      enriched.filter(
        (c) => c.targetUserId === currentUser?.id && c.status === "pending",
      ),
    [enriched, currentUser],
  );

  const outgoing = useMemo(
    () =>
      enriched.filter(
        (c) => c.creatorId === currentUser?.id && c.targetUserId,
      ),
    [enriched, currentUser],
  );

  const value = useMemo(
    () => ({
      loading,
      challenges: enriched,
      publicChallenges,
      incoming,
      outgoing,
      getByCreator,
      getReceivedBy,
      createChallenge,
      addChallenge,
      updateStatus,
      acceptChallenge,
      rejectChallenge,
      completeChallenge,
      makeChallengePublic,
      submitSolution,
      reviewSubmission,
      commentOnChallenge,
      likeComment,
      replyComment,
      likeReply,
      removeChallenge,
      toggleLike,
      hasLiked,
    }),
    [
      loading,
      enriched,
      publicChallenges,
      incoming,
      outgoing,
      getByCreator,
      getReceivedBy,
      createChallenge,
      updateStatus,
      acceptChallenge,
      rejectChallenge,
      completeChallenge,
      makeChallengePublic,
      submitSolution,
      reviewSubmission,
      commentOnChallenge,
      likeComment,
      replyComment,
      likeReply,
      removeChallenge,
      toggleLike,
      hasLiked,
    ],
  );

  return (
    <ChallengesContext.Provider value={value}>
      {children}
    </ChallengesContext.Provider>
  );
}

export function useChallenges() {
  const ctx = useContext(ChallengesContext);
  if (!ctx) {
    throw new Error("useChallenges must be used inside <ChallengesProvider>.");
  }
  return ctx;
}