import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./SplashScreen.css";
import logoTitle from "@/src/config/logoTitle";
import website_name from "@/src/config/website";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookmark,
  faCalendarAlt,
  faChevronDown,
  faCircleArrowRight,
  faClosedCaptioning,
  faFilter,
  faFilm,
  faHistory,
  faMagnifyingGlass,
  faMicrophone,
  faPlay,
  faShieldHalved,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import getTopSearch from "@/src/utils/getTopSearch.utils";
import {
  fetchAnikotoCatalog,
  mapAnikotoCardItem,
} from "@/src/utils/anikotoSeries.utils";

const NAV_LINKS = [
  { to: "/home", label: "Home" },
  { to: "/filter", label: "Browse & Filter" },
  { to: "/schedule", label: "Schedule" },
  { to: "/watch2gether", label: "Watch2gether" },
  { to: "/watchlist", label: "Watchlist" },
  { to: "/movie", label: "Movies" },
  { to: "/most-popular", label: "Popular" },
];

const FEATURES = [
  {
    icon: faFilm,
    title: "11,000+ Anime Library",
    desc: "Stream classic series, seasonal hits, movies, OVAs, and ONAs in crisp HD with both Sub and Dub audio.",
  },
  {
    icon: faUsers,
    title: "Watch2Gether Live Sync",
    desc: "Create a room in one click, share your invite link, and watch episodes in real-time sync with live chat.",
  },
  {
    icon: faFilter,
    title: "Advanced Filter & A–Z",
    desc: "Find exactly what to watch by genre, season, year, rating, format, or alphabetical A–Z index.",
  },
  {
    icon: faBookmark,
    title: "Watchlist & Weekly Schedule",
    desc: "Save your anime progress locally without forced sign-ups and track upcoming airing times in your timezone.",
  },
];

const FAQS = [
  {
    q: `What is ${website_name}?`,
    a: `${website_name} is a fast, modern anime streaming platform featuring thousands of subbed and dubbed titles, real-time Watch2Gether rooms, and an organized weekly airing schedule.`,
  },
  {
    q: `Is ${website_name} free to use without an account?`,
    a: "Yes. You can stream anime, save your Watchlist, rate titles, and host or join Watch2Gether rooms immediately without creating an account.",
  },
  {
    q: "How does Watch2Gether work?",
    a: 'Click "Watch Together" on any episode (or visit /watch2gether) to create a synced room. Share the room link with friends so everyone watches at the exact same timestamp with live chat.',
  },
  {
    q: "Does it support both Sub and Dub?",
    a: "Yes. Whenever an episode has both Subbed and Dubbed tracks available, you can switch between them directly from the server selector below the player.",
  },
];

const QUICK_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Isekai",
  "Romance",
  "Sci-Fi",
  "Shounen",
  "Slice of Life",
  "Supernatural",
  "Thriller",
];

function SplashScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [topSearch, setTopSearch] = useState([]);
  const [trendingPosters, setTrendingPosters] = useState([]);
  const [continueList, setContinueList] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("continueWatching") || "[]"
      );
      if (Array.isArray(saved)) {
        saved.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setContinueList(saved.slice(0, 4));
      }
    } catch {
      // ignore storage errors
    }

    const fetchTopSearch = async () => {
      const [data, catalog] = await Promise.all([
        getTopSearch(),
        fetchAnikotoCatalog().catch(() => []),
      ]);
      if (data) setTopSearch(data);
      if (Array.isArray(catalog) && catalog.length > 0) {
        const top6 = [...catalog]
          .sort(
            (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)
          )
          .slice(0, 6)
          .map((item, idx) => mapAnikotoCardItem(item, idx));
        setTrendingPosters(top6);
      }
    };
    fetchTopSearch();
  }, []);

  const handleSearchSubmit = useCallback(() => {
    const trimmedSearch = search.trim();
    if (!trimmedSearch) return;
    navigate(`/search?keyword=${encodeURIComponent(trimmedSearch)}`);
  }, [search, navigate]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        handleSearchSubmit();
      }
    },
    [handleSearchSubmit]
  );

  return (
    <div className="min-h-screen w-full anime-cosmic-bg text-white relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-20 blur-md bg-cover bg-center"
        style={{
          backgroundImage: "url('/banner.webp')",
          maskImage: "linear-gradient(to bottom, black 30%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 30%, transparent 100%)",
        }}
      />
      <div className="relative z-10 max-w-[1300px] mx-auto px-6 pt-8 pb-16 max-[600px]:px-4 max-[600px]:pt-5">
        {/* Top Navigation */}
        <nav className="relative flex items-center justify-between mb-8">
          <Link to="/home" className="shrink-0">
            <img
              src="https://res.cloudinary.com/dvsposgjc/image/upload/v1738498794/cwbpwul5g65igexhypj9.webp"
              alt={logoTitle}
              className="w-[170px] h-[42px] object-contain"
            />
          </Link>

          <div className="flex items-center gap-x-7 font-semibold text-sm text-gray-300 max-[900px]:hidden">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="hover:text-[#ffe0a6] transition"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/home"
              className="hidden sm:inline-flex items-center gap-2 bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-4 py-2 rounded-full transition"
            >
              <FontAwesomeIcon icon={faPlay} className="text-[10px]" />
              Enter Site
            </Link>

            <button
              onClick={() => setIsModalOpen((prev) => !prev)}
              className="min-[901px]:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white"
              aria-label="Toggle Menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>

          {isModalOpen && (
            <div className="min-[901px]:hidden absolute top-14 inset-x-0 z-50 bg-[#161824] border border-white/10 rounded-2xl p-5 flex flex-col gap-3 shadow-2xl">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsModalOpen(false)}
                  className="text-sm font-semibold text-gray-200 hover:text-[#ffe0a6] py-1"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </nav>

        {/* Hero Card */}
        <section className="splashscreen relative rounded-[28px] border border-white/10 min-h-[490px] flex items-center shadow-2xl">
          <div className="relative z-40 w-full max-w-[680px] px-12 py-12 max-[780px]:px-6 max-[780px]:py-10">
            <div className="inline-flex items-center gap-2 bg-[#ffe0a6]/15 border border-[#ffe0a6]/30 text-[#ffe0a6] text-xs font-bold px-3.5 py-1 rounded-full mb-5">
              <span className="w-2 h-2 rounded-full bg-[#ffe0a6] animate-pulse" />
              HD Sub &amp; Dub · Watch2Gether Live
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-white max-[600px]:text-2xl">
              Stream Your Favorite Anime{" "}
              <span className="text-[#ffe0a6]">Without Limits</span>
            </h1>
            <p className="text-sm text-gray-300 mt-3 max-w-lg leading-relaxed">
              Discover trending series, track weekly airing schedules, and watch
              together with friends in real-time synchronized rooms.
            </p>

            {/* Search Input */}
            <div className="w-full flex gap-2.5 mt-6">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search anime (e.g. One Piece, Naruto, Dandadan)..."
                  className="w-full py-3.5 pl-11 pr-4 rounded-xl bg-[#0c0d14]/90 border border-white/15 focus:border-[#ffe0a6] text-sm text-white placeholder-gray-400 outline-none transition"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className="absolute left-4 top-4 text-gray-400 text-sm"
                />
              </div>
              <button
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black px-5 rounded-xl font-bold text-sm transition shrink-0"
                onClick={handleSearchSubmit}
              >
                Search
              </button>
            </div>

            {/* Top Search Chips */}
            {topSearch.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-400 mr-1">
                  Trending:
                </span>
                {topSearch.slice(0, 7).map((item, index) => (
                  <Link
                    key={index}
                    to={item.link}
                    className="text-xs bg-white/5 hover:bg-[#ffe0a6] hover:text-black border border-white/10 text-gray-200 px-3 py-1 rounded-full transition truncate max-w-[180px]"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            )}

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/home"
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black py-3.5 px-7 rounded-xl font-bold text-base inline-flex items-center gap-2.5 transition shadow-lg shadow-[#ffe0a6]/10"
              >
                Watch Anime Now
                <FontAwesomeIcon icon={faCircleArrowRight} />
              </Link>
              <Link
                to="/watch2gether"
                className="bg-white/10 hover:bg-white/15 border border-white/10 text-white py-3.5 px-6 rounded-xl font-semibold text-sm inline-flex items-center gap-2 transition"
              >
                <FontAwesomeIcon icon={faUsers} className="text-[#ffe0a6]" />
                Join Watch2Gether
              </Link>
            </div>
          </div>

          <div className="splashoverlay pointer-events-none" />
          <img
            src="/banner.webp"
            alt={`${website_name} Banner`}
            className="w-[62%] h-full object-cover absolute right-0 top-0 bottom-0 max-[780px]:w-full max-[780px]:opacity-30"
          />
        </section>

        {/* Quick Stats Strip */}
        <section className="grid grid-cols-4 gap-4 mt-8 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
          {[
            { label: "Anime Titles", value: "11,100+", icon: faFilm },
            { label: "Audio Tracks", value: "Sub & Dub", icon: faShieldHalved },
            { label: "Live Sync", value: "Watch2Gether", icon: faUsers },
            { label: "Airing Updates", value: "Weekly Schedule", icon: faCalendarAlt },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[#141622] border border-white/10 rounded-2xl px-5 py-4 flex items-center gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ffe0a6]/15 text-[#ffe0a6] flex items-center justify-center shrink-0">
                <FontAwesomeIcon icon={stat.icon} />
              </div>
              <div>
                <p className="text-base font-bold text-white">{stat.value}</p>
                <p className="text-xs text-gray-400">{stat.label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Continue Watching Jump-Back Strip (for returning users) */}
        {continueList.length > 0 && (
          <section className="mt-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FontAwesomeIcon icon={faHistory} className="text-[#ffe0a6]" />
                Continue Watching
              </h2>
              <Link
                to="/home"
                className="text-xs font-semibold text-[#ffe0a6] hover:underline"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-3 max-[900px]:grid-cols-2 max-[500px]:grid-cols-1">
              {continueList.map((item, idx) => (
                <Link
                  key={`${item.id}-${idx}`}
                  to={`/watch/${item.id}?ep=${item.episodeId}`}
                  className="bg-[#141622] hover:border-[#ffe0a6]/50 border border-white/10 rounded-xl p-2.5 flex items-center gap-3 transition group"
                >
                  <img
                    src={item.poster || "/404.png"}
                    alt={item.title}
                    className="w-12 h-16 object-cover rounded-lg shrink-0 bg-[#0c0d14]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white group-hover:text-[#ffe0a6] line-clamp-1">
                      {item.title}
                    </p>
                    <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold bg-[#ffe0a6] text-black px-2 py-0.5 rounded-full">
                      <FontAwesomeIcon icon={faPlay} className="text-[9px]" />
                      Resume EP {item.episodeNum || 1}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Live Trending Now Poster Strip */}
        {trendingPosters.length > 0 && (
          <section className="mt-12">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Trending <span className="text-[#ffe0a6]">Now</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Most popular series right now — click any poster to start watching
                </p>
              </div>
              <Link
                to="/most-popular"
                className="text-xs font-bold text-[#ffe0a6] hover:underline"
              >
                See All →
              </Link>
            </div>
            <div className="grid grid-cols-6 gap-3.5 max-[1100px]:grid-cols-3 max-[540px]:grid-cols-2">
              {trendingPosters.map((item) => (
                <Link
                  key={item.id}
                  to={`/detail/${item.id}`}
                  className="flex flex-col gap-2 group"
                >
                  <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#141622] border border-white/10 group-hover:border-[#ffe0a6]/60 transition">
                    <img
                      src={item.poster || "/404.png"}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/80 backdrop-blur-sm px-2 py-1.5 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1">
                        {item.tvInfo?.sub && (
                          <span className="bg-[#B0E3AF] text-black font-bold px-1.5 py-[1px] rounded flex items-center gap-1">
                            <FontAwesomeIcon
                              icon={faClosedCaptioning}
                              className="text-[9px]"
                            />
                            {item.tvInfo.sub}
                          </span>
                        )}
                        {item.tvInfo?.dub && (
                          <span className="bg-[#B9E7FF] text-black font-bold px-1.5 py-[1px] rounded flex items-center gap-1">
                            <FontAwesomeIcon
                              icon={faMicrophone}
                              className="text-[9px]"
                            />
                            {item.tvInfo.dub}
                          </span>
                        )}
                      </div>
                      <span className="text-[#ffe0a6] font-bold">
                        {item.tvInfo?.rating ? `★ ${item.tvInfo.rating}` : "HD"}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-white group-hover:text-[#ffe0a6] line-clamp-2 leading-snug transition">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* One-Click Genre Discovery Bar */}
        <section className="mt-10 bg-[#141622] border border-white/10 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-[#ffe0a6]">
              Explore by Genre
            </h2>
            <Link
              to="/filter"
              className="text-xs text-gray-400 hover:text-[#ffe0a6]"
            >
              Advanced Filters →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_GENRES.map((genre) => (
              <Link
                key={genre}
                to={`/genre/${genre.split(" ").join("-")}`}
                className="text-xs font-semibold bg-[#0c0d14] hover:bg-[#ffe0a6] hover:text-black border border-white/10 text-gray-200 px-3.5 py-1.5 rounded-full transition"
              >
                {genre}
              </Link>
            ))}
          </div>
        </section>

        {/* Features Grid */}
        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Why Watch on <span className="text-[#ffe0a6]">{website_name}</span>?
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                Built for speed, clean viewing, and watching together with friends.
              </p>
            </div>
            <Link
              to="/filter"
              className="text-xs font-bold text-[#ffe0a6] hover:underline"
            >
              Explore Full Catalog →
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-4 max-[1024px]:grid-cols-2 max-[540px]:grid-cols-1">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="bg-[#141622] hover:border-[#ffe0a6]/40 border border-white/10 rounded-2xl p-5 flex flex-col gap-3 transition"
              >
                <div className="w-10 h-10 rounded-xl bg-[#ffe0a6] text-black flex items-center justify-center">
                  <FontAwesomeIcon icon={feat.icon} />
                </div>
                <h3 className="font-bold text-base text-white">{feat.title}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ + Info Section */}
        <section className="mt-14 grid grid-cols-2 gap-8 max-[900px]:grid-cols-1">
          <div className="bg-[#141622] border border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#ffe0a6] mb-3">
                About {website_name}
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                {website_name} brings together a massive anime catalog with a
                distraction-free player, Cinema &amp; Lights-Off modes,
                instant multi-filter browsing, and live Watch2Gether rooms.
              </p>
              <p className="text-sm text-gray-400 leading-relaxed mt-3">
                Use the search bar above or jump straight into the home
                dashboard to explore trending series, newly added episodes, and
                your personal watchlist.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {["/home", "/filter", "/schedule", "/watchlist", "/az-list"].map(
                (route) => (
                  <Link
                    key={route}
                    to={route}
                    className="text-xs bg-white/5 hover:bg-[#ffe0a6] hover:text-black border border-white/10 px-3 py-1.5 rounded-lg font-semibold transition"
                  >
                    {route}
                  </Link>
                )
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-bold text-white mb-1">
              Frequently Asked Questions
            </h2>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-[#141622] border border-white/10 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-sm font-semibold text-white hover:text-[#ffe0a6] transition"
                  >
                    <span>{item.q}</span>
                    <FontAwesomeIcon
                      icon={faChevronDown}
                      className={`text-xs transition-transform ${
                        isOpen ? "rotate-180 text-[#ffe0a6]" : "text-gray-400"
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-4 pb-4 text-xs text-gray-400 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-14 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-400">
          <p>© {website_name}. All rights reserved.</p>
          <div className="px-3 py-1 rounded-md bg-white/5 border border-white/15 text-[#ffe0a6] font-mono text-xs select-all">
            67HTT5FH
          </div>
          <p>
            {website_name} does not store any media files on its server; all
            streams are provided by third-party services.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default SplashScreen;
