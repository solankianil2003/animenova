import { useState, useEffect, useRef, useMemo } from "react";
import logoTitle from "@/src/config/logoTitle";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAt,
  faBars,
  faBell,
  faBookmark,
  faCalendarAlt,
  faCog,
  faFilter,
  faHistory,
  faRandom,
  faSignInAlt,
  faSignOutAlt,
  faUser,
  faUserFriends,
  faUsers,
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "@/src/context/LanguageContext";
import { useAuth } from "@/src/context/AuthContext";
import { useHomeInfo } from "@/src/context/HomeInfoContext";
import { getWatchlist } from "@/src/utils/watchlist.utils";
import { getWatchStreak } from "@/src/utils/streak.utils";
import {
  getEpisodeReminders,
  toggleEpisodeReminder,
} from "@/src/utils/reminders.utils";
import { Link, useLocation } from "react-router-dom";
import Sidebar from "../sidebar/Sidebar";
import { SearchProvider } from "@/src/context/SearchContext";
import WebSearch from "../searchbar/WebSearch";
import MobileSearch from "../searchbar/MobileSearch";
import { FaTelegramPlane } from "react-icons/fa";

const NAV_ITEMS = [
  { icon: faRandom, label: "Random", path: "/random" },
  { icon: faWandMagicSparkles, label: "Mood", path: "/mood" },
  { icon: faFilter, label: "Filter", path: "/filter" },
  { icon: faCalendarAlt, label: "Schedule", path: "/schedule" },
  { icon: faBookmark, label: "Watchlist", path: "/watchlist" },
  { icon: faUsers, label: "Watch2gether", path: "/watch2gether" },
];

function Navbar() {
  const location = useLocation();
  const { language, toggleLanguage } = useLanguage();
  const {
    user,
    watchlist: authWatchlist,
    notifications,
    markNotificationsRead,
    logout,
    openAuthModal,
  } = useAuth();
  const { homeInfo } = useHomeInfo();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [reminders, setReminders] = useState(() => getEpisodeReminders());
  const [alertsSeen, setAlertsSeen] = useState(false);
  const [streak, setStreak] = useState(() => getWatchStreak());

  useEffect(() => {
    const syncStreak = () => setStreak(getWatchStreak());
    window.addEventListener("animenova:streak-updated", syncStreak);
    return () =>
      window.removeEventListener("animenova:streak-updated", syncStreak);
  }, []);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const watchlistAlerts = useMemo(() => {
    const latest = Array.isArray(homeInfo?.latest_episode)
      ? homeInfo.latest_episode
      : [];
    if (latest.length === 0) return [];
    const activeWatchlist =
      authWatchlist && authWatchlist.length > 0 ? authWatchlist : getWatchlist();
    if (!activeWatchlist || activeWatchlist.length === 0) return [];

    const watchIds = new Set(activeWatchlist.map((w) => String(w.id)));
    const watchTitles = new Set(
      activeWatchlist
        .map((w) => String(w.title || "").trim().toLowerCase())
        .filter(Boolean)
    );

    return latest
      .filter(
        (ep) =>
          watchIds.has(String(ep.id)) ||
          watchTitles.has(String(ep.title || "").trim().toLowerCase())
      )
      .slice(0, 5);
  }, [homeInfo?.latest_episode, authWatchlist]);

  const publicDrops = useMemo(() => {
    const latest = Array.isArray(homeInfo?.latest_episode)
      ? homeInfo.latest_episode
      : [];
    if (latest.length === 0) return [];
    const alertIds = new Set(watchlistAlerts.map((a) => String(a.id)));
    return latest.filter((ep) => !alertIds.has(String(ep.id))).slice(0, 3);
  }, [homeInfo?.latest_episode, watchlistAlerts]);

  const unreadCount =
    (user ? (notifications || []).filter((n) => !n.read).length : 0) +
    reminders.length +
    (alertsSeen ? 0 : watchlistAlerts.length) +
    (alertsSeen || publicDrops.length === 0 ? 0 : 1);
  const [isNotHomePage, setIsNotHomePage] = useState(
    location.pathname !== "/" && location.pathname !== "/home"
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    const syncReminders = () => setReminders(getEpisodeReminders());
    window.addEventListener("animenova:reminders-changed", syncReminders);
    window.addEventListener("storage", syncReminders);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("animenova:reminders-changed", syncReminders);
      window.removeEventListener("storage", syncReminders);
    };
  }, []);

  const handleRandomClick = () => {
    if (location.pathname === "/random") {
      window.location.reload();
    }
  };

  useEffect(() => {
    setIsNotHomePage(
      location.pathname !== "/" && location.pathname !== "/home"
    );
  }, [location.pathname]);

  return (
    <SearchProvider>
      <nav
        className={`fixed top-0 left-0 w-full z-[1000000] px-5 py-3 max-[600px]:px-3 max-[600px]:py-2.5 transition-all duration-300 ease-in-out ${
          isNotHomePage || isScrolled
            ? "bg-[#141622]/90 backdrop-blur-xl border-b border-white/10 shadow-lg"
            : "bg-gradient-to-b from-[#0c0d14]/90 to-transparent"
        } max-[600px]:bg-[#141622]/95`}
      >
        <div className="mx-auto flex w-full max-w-[2048px] items-center justify-between gap-4 min-w-0 max-[600px]:gap-2">
          {/* Menu + Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open menu"
              className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white hover:text-[#ffe0a6] transition cursor-pointer"
            >
              <FontAwesomeIcon icon={faBars} className="text-base" />
            </button>
            <Link to="/home" className="shrink-0 flex items-center">
              <img
                src="https://res.cloudinary.com/dvsposgjc/image/upload/v1738498794/cwbpwul5g65igexhypj9.webp"
                alt={logoTitle}
                className="w-[165px] h-[42px] object-contain max-[480px]:w-[135px] max-[480px]:h-[34px]"
              />
            </Link>
          </div>

          {/* Search */}
          <div className="flex flex-1 min-w-0 justify-center max-[600px]:flex-none max-[600px]:justify-end">
            <WebSearch />
          </div>

          {/* Actions */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {NAV_ITEMS.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== "/random" &&
                  location.pathname.startsWith(`${item.path}/`));
              return (
                <Link
                  key={item.path}
                  to={
                    item.path === "/random"
                      ? location.pathname === "/random"
                        ? "#"
                        : "/random"
                      : item.path
                  }
                  onClick={
                    item.path === "/random" ? handleRandomClick : undefined
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition ${
                    isActive
                      ? "bg-[#ffe0a6] text-black border-[#ffe0a6]"
                      : "bg-white/5 text-gray-200 border-white/10 hover:bg-white/10 hover:text-[#ffe0a6]"
                  }`}
                >
                  <FontAwesomeIcon icon={item.icon} className="text-[11px]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div
              className="flex items-center bg-white/5 border border-white/10 rounded-full p-0.5 ml-1"
              title="Preferred anime title language"
            >
              {["EN", "JP"].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleLanguage(lang)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-full transition ${
                    language === lang
                      ? "bg-[#ffe0a6] text-black"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <a
              href="https://t.me/animenova_discussion"
              target="_blank"
              rel="noreferrer"
              className="w-8 h-8 rounded-full bg-[#229ED9]/20 hover:bg-[#229ED9]/35 border border-[#229ED9]/40 flex items-center justify-center text-[#5cc8ff] transition ml-0.5"
              title="Join Telegram"
            >
              <FaTelegramPlane className="text-sm" />
            </a>

            {streak.days > 0 && (
              <Link
                to={user ? "/profile" : "/watchlist"}
                title={`Watch Streak: ${streak.days} day(s) • Rank: ${streak.rank} (${streak.episodes} eps)`}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ffdd95]/15 border border-[#ffdd95]/30 text-[11px] font-bold text-[#ffdd95] hover:bg-[#ffdd95]/25 transition"
              >
                <span>🔥 {streak.days}d</span>
                <span className="hidden xl:inline text-white/75 font-semibold">
                  • {streak.rank}
                </span>
              </Link>
            )}

            {/* Notification Bell (Visible to all users: public drops + personal alerts when signed in) */}
            <div className="relative ml-1" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setUserMenuOpen(false);
                  setAlertsSeen(true);
                  if (user && !notifOpen && unreadCount > 0) {
                    markNotificationsRead();
                  }
                }}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-gray-200 hover:text-[#ffe0a6] transition relative"
                title="Notifications"
              >
                <FontAwesomeIcon icon={faBell} className="text-sm" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#141622] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-[1000010]">
                  <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#ffe0a6]">
                      Notifications
                    </span>
                    {user ? (
                      <Link
                        to="/profile?tab=notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-gray-400 hover:text-white"
                      >
                        View all
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          openAuthModal("login");
                        }}
                        className="text-[11px] text-[#ffe0a6] hover:underline font-semibold"
                      >
                        Sign in for personal alerts
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                    {watchlistAlerts.length > 0 && (
                      <div className="bg-[#18192a]/90">
                        <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#ffdd95]">
                          New Watchlist Episodes ({watchlistAlerts.length})
                        </p>
                        {watchlistAlerts.map((ep) => (
                          <Link
                            key={ep.id}
                            to={`/watch/${ep.id}`}
                            onClick={() => setNotifOpen(false)}
                            className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-white/5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate hover:text-[#ffe0a6]">
                                {ep.title}
                              </p>
                              <p className="text-[10.5px] text-emerald-300">
                                New Episode Out
                                {ep?.tvInfo?.sub ? ` • Ep ${ep.tvInfo.sub}` : ""}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#ffdd95]/15 text-[#ffdd95] shrink-0">
                              Watch
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {reminders.length > 0 && (
                      <div className="bg-[#0e1019]/70">
                        <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Episode Reminders ({reminders.length})
                        </p>
                        {reminders.slice(0, 5).map((r) => (
                          <div
                            key={r.id}
                            className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-white/5"
                          >
                            <Link
                              to={`/watch/${r.id}`}
                              onClick={() => setNotifOpen(false)}
                              className="min-w-0 flex-1"
                            >
                              <p className="text-xs font-semibold text-white truncate hover:text-[#ffe0a6]">
                                {r.title}
                              </p>
                              <p className="text-[10.5px] text-gray-400">
                                {r.episodeNo
                                  ? `Episode ${r.episodeNo}`
                                  : "Upcoming"}
                                {r.airTime ? ` • ${r.airTime}` : ""}
                              </p>
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                const { list } = toggleEpisodeReminder(r);
                                setReminders(list);
                              }}
                              className="text-xs text-gray-400 hover:text-red-400 px-1"
                              title="Remove reminder"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {user && (notifications || []).length > 0 && (
                      <div>
                        <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#ffbade]">
                          Personal Alerts
                        </p>
                        {notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className="px-4 py-2.5">
                            <p className="text-xs font-bold text-white">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-gray-400 mt-0.5">
                              {n.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    {publicDrops.length > 0 && (
                      <div className="bg-[#111320]/70">
                        <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          Public Updates • Latest Episodes
                        </p>
                        {publicDrops.map((ep) => (
                          <Link
                            key={ep.id}
                            to={`/watch/${ep.id}`}
                            onClick={() => setNotifOpen(false)}
                            className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-white/5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate hover:text-[#ffe0a6]">
                                {ep.title}
                              </p>
                              <p className="text-[10.5px] text-gray-400">
                                Just Updated
                                {ep?.tvInfo?.sub ? ` • Ep ${ep.tvInfo.sub}` : ""}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-white/85 shrink-0">
                              Watch
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {(!user || (notifications || []).length === 0) &&
                      reminders.length === 0 &&
                      watchlistAlerts.length === 0 &&
                      publicDrops.length === 0 && (
                        <p className="px-4 py-4 text-xs text-gray-400">
                          No notifications yet.
                        </p>
                      )}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-2 ml-1">

                {/* User Avatar + Anikoto-style Member Dropdown */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen((prev) => !prev);
                      setNotifOpen(false);
                    }}
                    className="flex items-center gap-2 bg-[#ffe0a6]/15 hover:bg-[#ffe0a6]/25 border border-[#ffe0a6]/40 text-white pl-1.5 pr-3 py-1 rounded-full text-xs font-bold transition"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#ffe0a6] text-black flex items-center justify-center uppercase text-[11px] overflow-hidden">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.username.charAt(0)
                      )}
                    </span>
                    <span className="max-w-[90px] truncate text-[#ffe0a6]">
                      {user.username}
                    </span>
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-[#141622] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-[1000010]">
                      {[
                        { label: "Profile", to: "/profile", icon: faUser },
                        {
                          label: "Public profile",
                          to: "/profile?tab=public",
                          icon: faAt,
                        },
                        {
                          label: "Friends",
                          to: "/profile?tab=friends",
                          icon: faUserFriends,
                        },
                        {
                          label: "Continue Watching",
                          to: "/profile?tab=continue",
                          icon: faHistory,
                        },
                        {
                          label: "Watch List",
                          to: "/watchlist",
                          icon: faBookmark,
                        },
                        {
                          label: "Notification",
                          to: "/profile?tab=notifications",
                          icon: faBell,
                        },
                        {
                          label: "Settings",
                          to: "/profile?tab=settings",
                          icon: faCog,
                        },
                      ].map((item) => (
                        <Link
                          key={item.label}
                          to={item.to}
                          onClick={() => setUserMenuOpen(false)}
                          className="px-4 py-2 text-xs font-semibold text-gray-200 hover:bg-white/5 hover:text-[#ffe0a6] flex items-center gap-2.5 transition"
                        >
                          <FontAwesomeIcon
                            icon={item.icon}
                            className="w-3.5 text-gray-400"
                          />
                          <span>{item.label}</span>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold text-red-400 hover:bg-white/5 border-t border-white/10 flex items-center gap-2.5"
                      >
                        <FontAwesomeIcon icon={faSignOutAlt} className="w-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="ml-1 bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-4 py-1.5 rounded-full flex items-center gap-1.5 transition"
              >
                <FontAwesomeIcon icon={faSignInAlt} className="text-[11px]" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-[2048px]">
          <MobileSearch />
        </div>
      </nav>
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
    </SearchProvider>
  );
}

export default Navbar;
