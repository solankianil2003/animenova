import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import axios from "axios";
import { getRandomAnimeAvatar } from "@/src/config/avatars";

const TOKEN_KEY = "animenova_auth_token";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [ratings, setRatings] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login");

  const openAuthModal = useCallback((mode = "login") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      if (!token) {
        setUser(null);
        setWatchlist([]);
        setRatings({});
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const res = await axios.get("/auth-api/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active && res?.data?.ok) {
          setUser(res.data.user);
          setWatchlist(res.data.watchlist || []);
          setRatings(res.data.ratings || {});
          setNotifications(res.data.notifications || []);
        }
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          setToken("");
          setUser(null);
          setWatchlist([]);
          setRatings({});
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    loadSession();
    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(async ({ identifier, password }) => {
    const res = await axios.post("/auth-api/login", { identifier, password });
    const { token: nextToken, user: nextUser, watchlist: wl, ratings: rt } =
      res.data;
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setWatchlist(wl || []);
    setRatings(rt || {});
    setNotifications(res.data.notifications || []);
    setIsAuthModalOpen(false);
    return nextUser;
  }, []);

  const register = useCallback(async ({ username, email, password }) => {
    const res = await axios.post("/auth-api/register", {
      username,
      email,
      password,
      avatar: getRandomAnimeAvatar(),
    });
    const { token: nextToken, user: nextUser, watchlist: wl, ratings: rt } =
      res.data;
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setWatchlist(wl || []);
    setRatings(rt || {});
    setNotifications(res.data.notifications || []);
    setIsAuthModalOpen(false);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) {
        await axios.post(
          "/auth-api/logout",
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setUser(null);
      setWatchlist([]);
      setRatings({});
      setNotifications([]);
    }
  }, [token]);

  const updateWatchlist = useCallback(
    async (anime, listStatus) => {
      if (!token || !user) {
        openAuthModal("login");
        return null;
      }
      const res = await axios.post(
        "/auth-api/watchlist",
        { anime, listStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const next = res?.data?.watchlist || [];
      setWatchlist(next);
      return next;
    },
    [token, user, openAuthModal]
  );

  const updateRating = useCallback(
    async (animeId, score) => {
      if (!token || !user) {
        openAuthModal("login");
        return null;
      }
      const res = await axios.post(
        "/auth-api/rating",
        { animeId, score },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const next = res?.data?.ratings || {};
      setRatings(next);
      return next;
    },
    [token, user, openAuthModal]
  );

  const updateProfile = useCallback(
    async (payload) => {
      if (!token || !user) {
        openAuthModal("login");
        return null;
      }
      const res = await axios.post("/auth-api/profile", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res?.data?.user) {
        setUser(res.data.user);
      }
      return res?.data?.user || null;
    },
    [token, user, openAuthModal]
  );

  const markNotificationsRead = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.post(
        "/auth-api/notifications/read",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res?.data?.notifications) {
        setNotifications(res.data.notifications);
      }
    } catch {
      // ignore
    }
  }, [token]);

  const importWatchlist = useCallback(
    async (items) => {
      if (!token || !user) {
        openAuthModal("login");
        return null;
      }
      const res = await axios.post(
        "/auth-api/watchlist/import",
        { items },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res?.data?.watchlist) {
        setWatchlist(res.data.watchlist);
      }
      return res?.data?.watchlist || [];
    },
    [token, user, openAuthModal]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authLoading,
        watchlist,
        ratings,
        notifications,
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        updateWatchlist,
        updateRating,
        updateProfile,
        markNotificationsRead,
        importWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
