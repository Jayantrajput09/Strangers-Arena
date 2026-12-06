import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { api, setToken, getToken } from "../lib/api";
import { connectSocket, disconnectSocket } from "../lib/socket";

const AuthContext = createContext(null);

export function xpForLevel(level) {
  return 500 + (level - 1) * 250;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /* ---------- Init: check for existing token & load me ---------- */
  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!getToken()) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const { user } = await api.get("/api/auth/me");
        if (mounted) {
          setCurrentUser(user);
          connectSocket();
        }
      } catch {
        setToken(null);
      }
      if (mounted) setLoading(false);
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  /* ---------- Heartbeat (last seen) ---------- */
  useEffect(() => {
    if (!currentUser?.id) return;
    const tick = () => api.post("/api/auth/heartbeat").catch(() => {});
    const id = setInterval(tick, 45_000);
    return () => clearInterval(id);
  }, [currentUser?.id]);

  /* ---------- Register ---------- */
  const register = useCallback(async (data) => {
    const { token, user } = await api.post("/api/auth/register", data);
    setToken(token);
    setCurrentUser(user);
    connectSocket();
    return user;
  }, []);

  /* ---------- Login ---------- */
  const login = useCallback(async (data) => {
    const { token, user } = await api.post("/api/auth/login", data);
    setToken(token);
    setCurrentUser(user);
    connectSocket();
    return user;
  }, []);

  /* ---------- Logout ---------- */
  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {}
    disconnectSocket();
    setToken(null);
    setCurrentUser(null);
  }, []);

  /* ---------- Update user (patch) ---------- */
  const updateUser = useCallback(async (patch) => {
    const { user } = await api.patch("/api/users/me", patch);
    setCurrentUser(user);
    return user;
  }, []);

  const updatePrivacy = useCallback(
    (patch) => updateUser(patch),
    [updateUser],
  );

  const setBio = useCallback((bio) => updateUser({ bio }), [updateUser]);
  const setAvatar = useCallback(
    (avatar) => updateUser({ avatar }),
    [updateUser],
  );
  const setOnline = useCallback(
    (isOnline) => updateUser({ isOnline }),
    [updateUser],
  );

  const updateInterests = useCallback(async (interests) => {
    const { user } = await api.patch("/api/users/me/interests", interests);
    setCurrentUser(user);
    return user;
  }, []);

  const updateStats = useCallback(
    (patch) => updateUser({ stats: { ...currentUser?.stats, ...patch } }),
    [updateUser, currentUser],
  );

  const addXp = useCallback(async (amount) => {
    const { user, leveledUp, newLevel } = await api.post(
      "/api/users/me/xp",
      { amount },
    );
    setCurrentUser(user);
    return { levelUp: leveledUp, newLevel };
  }, []);

  const isUserActive = useCallback((u) => {
    if (!u?.isOnline || !u.lastSeenAt) return false;
    return Date.now() - new Date(u.lastSeenAt).getTime() < 90_000;
  }, []);

  const value = useMemo(
    () => ({
      ready: !loading,
      isAuthenticated: Boolean(currentUser),
      currentUser,
      user: currentUser,
      register,
      login,
      logout,
      updateUser,
      updatePrivacy,
      updateStats,
      updateInterests,
      setBio,
      setAvatar,
      setOnline,
      addXp,
      isUserActive,
      nextLevelXp: currentUser ? xpForLevel(currentUser.level) : 500,
    }),
    [
      loading,
      currentUser,
      register,
      login,
      logout,
      updateUser,
      updatePrivacy,
      updateStats,
      updateInterests,
      setBio,
      setAvatar,
      setOnline,
      addXp,
      isUserActive,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
}

export const useUser = useAuth;
export { AuthProvider as UserProvider };