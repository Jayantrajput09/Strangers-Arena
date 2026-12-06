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

const SocialContext = createContext(null);

export function SocialProvider({ children }) {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [follows, setFollows] = useState([]); // [{ follower, following }]

  /* ---------- Load ---------- */
  const loadUsers = useCallback(async () => {
    try {
      const { users } = await api.get("/api/users");
      setUsers(users);
    } catch (err) {
      console.error("loadUsers", err);
    }
  }, []);

  const loadFollows = useCallback(async () => {
    try {
      const { follows } = await api.get("/api/follows/all");
      setFollows(follows);
    } catch (err) {
      console.error("loadFollows", err);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setUsers([]);
      setFollows([]);
      return;
    }
    loadUsers();
    loadFollows();
  }, [currentUser, loadUsers, loadFollows]);

  /* ---------- Realtime: presence + follow refresh ---------- */
  useEffect(() => {
    if (!currentUser) return;
    const sock = getSocket();
    if (!sock) return;

    const onPresence = ({ userId, isOnline }) => {
      setUsers((list) =>
        list.map((u) =>
          u.id === userId
            ? { ...u, isOnline, lastSeenAt: new Date().toISOString() }
            : u,
        ),
      );
    };

    const refresh = () => loadFollows();

    sock.on("presence:update", onPresence);
    sock.on("follow:new", refresh);
    sock.on("follow:remove", refresh);

    return () => {
      sock.off("presence:update", onPresence);
      sock.off("follow:new", refresh);
      sock.off("follow:remove", refresh);
    };
  }, [currentUser, loadFollows]);

  /* ---------- Derived ---------- */
  const allUsers = useMemo(
    () => users.filter((u) => u.id !== currentUser?.id),
    [users, currentUser],
  );

  const userById = useCallback(
    (id) => users.find((u) => u.id === id) ?? null,
    [users],
  );

  const doesFollow = useCallback(
    (a, b) =>
      follows.some((f) => f.follower === a && f.following === b),
    [follows],
  );

  const isFollowing = useCallback(
    (targetId) => doesFollow(currentUser?.id, targetId),
    [doesFollow, currentUser],
  );

  const isFollowedBy = useCallback(
    (targetId) => doesFollow(targetId, currentUser?.id),
    [doesFollow, currentUser],
  );

  const isMutual = useCallback(
    (targetId) =>
      doesFollow(currentUser?.id, targetId) &&
      doesFollow(targetId, currentUser?.id),
    [doesFollow, currentUser],
  );

  /* ---------- Follow / Unfollow ---------- */
  const follow = useCallback(
    async (targetId) => {
      if (!currentUser?.id || !targetId) return;
      try {
        await api.post(`/api/follows/${targetId}`);
        setFollows((f) => [
          ...f,
          { follower: currentUser.id, following: targetId },
        ]);
      } catch (err) {
        console.error(err);
      }
    },
    [currentUser],
  );

  const unfollow = useCallback(
    async (targetId) => {
      if (!currentUser?.id || !targetId) return;
      try {
        await api.delete(`/api/follows/${targetId}`);
        setFollows((f) =>
          f.filter(
            (x) =>
              !(
                x.follower === currentUser.id &&
                x.following === targetId
              ),
          ),
        );
      } catch (err) {
        console.error(err);
      }
    },
    [currentUser],
  );

  const toggleFollow = useCallback(
    (targetId) => {
      return isFollowing(targetId) ? unfollow(targetId) : follow(targetId);
    },
    [isFollowing, follow, unfollow],
  );

  /* ---------- Lists ---------- */
  const getFollowingIds = useCallback(
    (id) =>
      follows.filter((f) => f.follower === id).map((f) => f.following),
    [follows],
  );

  const getFollowerIds = useCallback(
    (id) =>
      follows.filter((f) => f.following === id).map((f) => f.follower),
    [follows],
  );

  const getFollowing = useCallback(
    (id) => getFollowingIds(id).map(userById).filter(Boolean),
    [getFollowingIds, userById],
  );

  const getFollowers = useCallback(
    (id) => getFollowerIds(id).map(userById).filter(Boolean),
    [getFollowerIds, userById],
  );

  const followerCount = useCallback(
    (id) => getFollowerIds(id).length,
    [getFollowerIds],
  );

  const followingCount = useCallback(
    (id) => getFollowingIds(id).length,
    [getFollowingIds],
  );

  /* ---------- DM permission ---------- */
  const canDM = useCallback(
    (targetId) => {
      if (!currentUser?.id || !targetId || targetId === currentUser.id)
        return false;
      const target = userById(targetId);
      if (!target) return false;
      const privacy = target.dmPrivacy ?? "everyone";
      if (privacy === "nobody") return false;
      if (privacy === "everyone") return true;
      return isFollowedBy(targetId);
    },
    [currentUser, userById, isFollowedBy],
  );

  const value = useMemo(
    () => ({
      allUsers,
      userById,
      follow,
      unfollow,
      toggleFollow,
      isFollowing,
      isFollowedBy,
      isMutual,
      getFollowing,
      getFollowers,
      followerCount,
      followingCount,
      canDM,
    }),
    [
      allUsers,
      userById,
      follow,
      unfollow,
      toggleFollow,
      isFollowing,
      isFollowedBy,
      isMutual,
      getFollowing,
      getFollowers,
      followerCount,
      followingCount,
      canDM,
    ],
  );

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}

export function useSocial() {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error("useSocial must be used inside <SocialProvider>.");
  return ctx;
}