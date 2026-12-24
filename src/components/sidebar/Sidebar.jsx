import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookmark,
  faCalendarAlt,
  faClosedCaptioning,
  faFilm,
  faFilter,
  faFire,
  faHome,
  faMicrophone,
  faRandom,
  faSignInAlt,
  faSignOutAlt,
  faTimes,
  faTv,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FaTelegramPlane } from "react-icons/fa";
import { useLanguage } from "@/src/context/LanguageContext";
import { useAuth } from "@/src/context/AuthContext";
import logoTitle from "@/src/config/logoTitle";
import {
  cleanupScrollbar,
  toggleScrollbar,
} from "@/src/helper/toggleScrollbar";

const PRIMARY_LINKS = [
  { name: "Home", path: "/home", icon: faHome },
  { name: "Browse & Filter", path: "/filter", icon: faFilter },
  { name: "Weekly Schedule", path: "/schedule", icon: faCalendarAlt },
  { name: "Watch2gether", path: "/watch2gether", icon: faUsers },
  { name: "My Watchlist", path: "/watchlist", icon: faBookmark },
  { name: "Random Anime", path: "/random", icon: faRandom },
];

const CATEGORY_LINKS = [
  { name: "Subbed Anime", path: "/subbed-anime", icon: faClosedCaptioning },
  { name: "Dubbed Anime", path: "/dubbed-anime", icon: faMicrophone },
  { name: "Most Popular", path: "/most-popular", icon: faFire },
  { name: "Movies", path: "/movie", icon: faFilm },
  { name: "TV Series", path: "/tv", icon: faTv },
  { name: "OVAs", path: "/ova", icon: faFilm },
  { name: "ONAs", path: "/ona", icon: faFilm },
  { name: "Specials", path: "/special", icon: faFilm },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { language, toggleLanguage } = useLanguage();
  const { user, logout, openAuthModal } = useAuth();
  const location = useLocation();

  useEffect(() => {
    toggleScrollbar(isOpen);
    return () => {
      cleanupScrollbar();
    };
  }, [isOpen]);

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const isRouteActive = (path) =>
    location.pathname === path ||
    (path !== "/home" && location.pathname.startsWith(`${path}/`));

  const renderLink = (item, primary) => {
    const active = isRouteActive(item.path);
    return (
      <li key={item.path}>
        <Link
          to={item.path}
          className={`group flex items-center gap-3 rounded-xl px-3 ${
            primary ? "py-2.5 text-sm font-semibold" : "py-2 text-[13px] font-medium"
          } transition-all duration-200 ${
            active
              ? "bg-gradient-to-r from-[#ffe0a6] to-[#f5c76b] text-black shadow-[0_8px_22px_-10px_rgba(255,224,166,0.75)]"
              : "text-gray-300 hover:bg-white/[0.06] hover:text-[#ffe0a6] hover:translate-x-0.5"
          }`}
        >
          <FontAwesomeIcon
            icon={item.icon}
            className={`w-4 text-center ${
              primary ? "text-sm" : "text-xs"
            } ${
              active
                ? "text-black"
                : primary
                  ? "text-[#ffe0a6]"
                  : "text-gray-500 group-hover:text-[#ffe0a6]"
            } transition`}
          />
          <span className="truncate">{item.name}</span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 w-screen h-screen bg-black/70 backdrop-blur-sm transition-opacity"
          onClick={onClose}
          style={{ zIndex: 1000100 }}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-[300px] max-w-[86vw] bg-[#10111a]/95 backdrop-blur-2xl border-r border-white/10 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ zIndex: 1000200 }}
      >
        {/* Drawer Header */}
        <div className="relative px-4 py-4 border-b border-white/10 flex items-center justify-between overflow-hidden">
          <div className="pointer-events-none absolute -top-10 -left-8 h-28 w-28 rounded-full bg-[#ffe0a6]/10 blur-2xl" />
          <Link to="/home" className="relative shrink-0">
            <img
              src="https://res.cloudinary.com/dvsposgjc/image/upload/v1738498794/cwbpwul5g65igexhypj9.webp"
              alt={logoTitle}
              className="w-[140px] h-[34px] object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="relative w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white transition"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {/* Title Language */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Title Language
          </span>
          <div className="flex bg-[#0c0d14] border border-white/10 rounded-full p-0.5">
            {["EN", "JP"].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLanguage(lang)}
                className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full transition ${
                  language === lang
                    ? "bg-[#ffe0a6] text-black"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Nav Sections */}
        <div className="sidebar flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-6">
          <div>
            <p className="px-3 mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <span className="h-3 w-1 rounded-full bg-[#ffe0a6]" />
              Discover
            </p>
            <ul className="flex flex-col gap-1">
              {PRIMARY_LINKS.map((item) => renderLink(item, true))}
            </ul>
          </div>

          <div>
            <p className="px-3 mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <span className="h-3 w-1 rounded-full bg-[#8b5cf6]" />
              Browse Categories
            </p>
            <ul className="flex flex-col gap-0.5">
              {CATEGORY_LINKS.map((item) => renderLink(item, false))}
            </ul>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-3 border-t border-white/10 flex flex-col gap-2">
          {user ? (
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between">
              <Link
                to="/profile"
                className="flex items-center gap-2 min-w-0 flex-1 hover:text-[#ffe0a6]"
              >
                <span className="w-6 h-6 rounded-full bg-[#ffe0a6] text-black font-bold text-xs flex items-center justify-center uppercase shrink-0 overflow-hidden">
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
                <span className="text-xs font-bold text-white truncate">
                  {user.username}
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-xs text-red-400 hover:text-red-300 font-semibold"
                title="Sign Out"
              >
                <FontAwesomeIcon icon={faSignOutAlt} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal("login");
              }}
              className="w-full bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <FontAwesomeIcon icon={faSignInAlt} />
              <span>Sign In / Create Account</span>
            </button>
          )}
          <a
            href="https://t.me/animenova_discussion"
            target="_blank"
            rel="noreferrer"
            className="w-full bg-[#229ED9]/20 hover:bg-[#229ED9]/30 border border-[#229ED9]/30 text-[#6dd0ff] font-semibold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <FaTelegramPlane className="text-sm" />
            <span>Join Telegram Community</span>
          </a>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
