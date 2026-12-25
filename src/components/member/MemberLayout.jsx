import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faBookmark,
  faCheckCircle,
  faCog,
  faEdit,
  faHeart,
  faHistory,
  faSignInAlt,
  faSignOutAlt,
  faUser,
  faUserFriends,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/src/context/AuthContext";
import { computeAnimeRank } from "@/src/utils/animeRank.utils";

const MEMBER_NAV = [
  { key: "profile", label: "Profile", to: "/profile", icon: faUser },
  {
    key: "friends",
    label: "Friends",
    to: "/profile?tab=friends",
    icon: faUserFriends,
  },
  {
    key: "continue",
    label: "Continue Watching",
    to: "/profile?tab=continue",
    icon: faHistory,
  },
  { key: "watchlist", label: "Watch List", to: "/watchlist", icon: faBookmark },
  {
    key: "notifications",
    label: "Notification",
    to: "/profile?tab=notifications",
    icon: faBell,
  },
  {
    key: "settings",
    label: "Settings",
    to: "/profile?tab=settings",
    icon: faCog,
  },
];

export default function MemberLayout({ activeKey, children }) {
  const { user, ratings, watchlist, logout, openAuthModal } = useAuth();

  if (!user) {
    return (
      <div className="min-h-[80vh] w-full px-6 pt-[120px] pb-16 text-white flex items-center justify-center">
        <div className="bg-[#141622] border border-white/10 rounded-2xl p-10 max-w-md text-center flex flex-col items-center gap-4">
          <FontAwesomeIcon icon={faUser} className="text-4xl text-[#ffe0a6]" />
          <h1 className="text-2xl font-bold">Sign In to Continue</h1>
          <p className="text-sm text-gray-400">
            Create an account or sign in to access your Profile, Watch List,
            Ratings, Notifications, and Watch2Gether.
          </p>
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold px-6 py-2.5 rounded-full flex items-center gap-2 text-sm transition"
            >
              <FontAwesomeIcon icon={faSignInAlt} />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="bg-white/10 hover:bg-white/20 text-white font-semibold px-5 py-2.5 rounded-full text-sm transition"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  let continueCount = 0;
  try {
    continueCount = JSON.parse(
      localStorage.getItem("continueWatching") || "[]"
    ).length;
  } catch {
    continueCount = 0;
  }
  const rank = computeAnimeRank({ watchlist, ratings, continueCount });
  const ratedCount = Object.keys(ratings || {}).length;

  return (
    <div className="min-h-[85vh] max-w-[1360px] mx-auto w-full px-6 pt-[96px] pb-16 text-white max-[600px]:px-4 max-[600px]:pt-[80px]">
      <div className="grid grid-cols-[260px,minmax(0,1fr)] gap-6 max-[1024px]:grid-cols-1">
        {/* Left Member Sidebar Card (exact anikoto.cz layout, Animenova colors) */}
        <aside className="bg-[#141622] border border-white/10 rounded-xl overflow-hidden h-fit flex flex-col">
          <div className="p-5 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#ffe0a6] bg-[#ffe0a6] text-black font-extrabold text-3xl flex items-center justify-center uppercase">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.username.charAt(0)
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-gray-400">
              <Link to="/profile" className="hover:text-[#ffe0a6]">
                Profile
              </Link>
              <span>·</span>
              <Link to="/profile?tab=settings" className="hover:text-[#ffe0a6]">
                Settings
              </Link>
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <h2 className="text-lg font-bold text-white">{user.username}</h2>
              <FontAwesomeIcon
                icon={faCheckCircle}
                className="text-gray-400 text-xs"
                title="Verified member"
              />
              <Link
                to="/profile?tab=settings"
                className="text-gray-400 hover:text-[#ffe0a6] text-xs ml-0.5"
                title="Edit profile"
              >
                <FontAwesomeIcon icon={faEdit} />
              </Link>
            </div>

            <span
              className={`mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${rank.color}`}
              title={
                rank.nextRank
                  ? `${rank.pointsToNext} pts to ${rank.nextRank.title}`
                  : "Max Rank Achieved!"
              }
            >
              <span>{rank.badge}</span>
              <span>{rank.title}</span>
              <span className="opacity-75">· {rank.points} pts</span>
            </span>

            <div className="w-full mt-5 flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Rated</span>
                <span className="text-gray-200 font-semibold">{ratedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Join date</span>
                <span className="text-gray-200 font-semibold">
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Recent"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Watch list</span>
                <span className="text-[#ffe0a6] font-bold">
                  {watchlist.length}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom 2-column action strip */}
          <div className="border-t border-white/10 grid grid-cols-2 divide-x divide-white/10 text-xs font-semibold">
            <Link
              to="/watch2gether"
              className="py-3 flex items-center justify-center gap-1.5 text-gray-300 hover:bg-white/5 hover:text-[#ffe0a6] transition"
            >
              <FontAwesomeIcon icon={faHeart} className="text-[11px]" />
              <span>Watch2Gether</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="py-3 flex items-center justify-center gap-1.5 text-gray-300 hover:bg-red-500/15 hover:text-red-300 transition"
            >
              <FontAwesomeIcon icon={faSignOutAlt} className="text-[11px]" />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        {/* Right Main Panel */}
        <div className="min-w-0">
          {/* Single Unified Member Nav Bar (exact anikoto.cz bar) */}
          <nav className="bg-[#141622] border border-white/10 rounded-xl px-4 py-2.5 mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
            {MEMBER_NAV.map((nav) => {
              const isActive =
                activeKey === nav.key ||
                (activeKey === "public" && nav.key === "profile");
              return (
                <Link
                  key={nav.key}
                  to={nav.to}
                  className={`flex items-center gap-1.5 py-1 transition ${
                    isActive
                      ? "text-[#ffe0a6] font-bold"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <FontAwesomeIcon icon={nav.icon} className="text-[11px]" />
                  <span>{nav.label}</span>
                </Link>
              );
            })}
          </nav>

          {children}
        </div>
      </div>
    </div>
  );
}
