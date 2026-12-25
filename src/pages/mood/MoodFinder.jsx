import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faCoffee,
  faFilm,
  faFire,
  faGhost,
  faPlay,
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import {
  fetchAnikotoCatalog,
  mapAnikotoCardItem,
} from "@/src/utils/anikotoSeries.utils";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";
import { updatePageSeo } from "@/src/utils/seo.utils";

const MOODS = [
  {
    key: "hype",
    label: "Hype & Action",
    desc: "High-energy battles, shonen & adventure",
    icon: faFire,
    match: (item) =>
      (item.terms_by_type?.genre || []).some((g) =>
        ["Action", "Adventure", "Super Power", "Martial Arts"].includes(g)
      ),
  },
  {
    key: "chill",
    label: "Chill & Comedy",
    desc: "Lighthearted slice of life & laughs",
    icon: faCoffee,
    match: (item) =>
      (item.terms_by_type?.genre || []).some((g) =>
        ["Comedy", "Slice of Life", "Romance"].includes(g)
      ),
  },
  {
    key: "dark",
    label: "Dark & Thriller",
    desc: "Mystery, psychological & supernatural",
    icon: faGhost,
    match: (item) =>
      (item.terms_by_type?.genre || []).some((g) =>
        ["Mystery", "Psychological", "Thriller", "Horror", "Supernatural"].includes(g)
      ),
  },
  {
    key: "binge",
    label: "Short Binge (≤ 13 Eps)",
    desc: "Finished series you can finish in one weekend",
    icon: faBolt,
    match: (item) =>
      item.status === "Finished Airing" &&
      Number(item.episodes_count) > 0 &&
      Number(item.episodes_count) <= 13,
  },
  {
    key: "movies",
    label: "Top Anime Movies",
    desc: "Feature-length anime films",
    icon: faFilm,
    match: (item) =>
      (item.terms_by_type?.type || []).some(
        (t) => t.toLowerCase() === "movie"
      ),
  },
];

export default function MoodFinder() {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMood, setActiveMood] = useState("hype");

  useEffect(() => {
    updatePageSeo({
      title: "Anime Mood Finder — What Should I Watch? | Animenova",
      description:
        "Pick your mood — Hype Action, Chill Comedy, Dark Thriller, Short Binge, or Top Movies — and start watching on Animenova.",
      canonicalPath: "/mood",
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetchAnikotoCatalog()
      .then((items) => {
        if (active) setCatalog(items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentMood = MOODS.find((m) => m.key === activeMood) || MOODS[0];

  const recommendations = useMemo(() => {
    const matched = catalog.filter(currentMood.match);
    const pool = matched.length > 0 ? matched : catalog;
    return [...pool]
      .sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0))
      .slice(0, 12)
      .map((item, idx) => mapAnikotoCardItem(item, idx));
  }, [catalog, currentMood]);

  const handleSurpriseMe = () => {
    navigate("/random");
  };

  return (
    <div className="min-h-screen w-full bg-[#0e0e16] text-white pt-[96px] pb-16 px-4 max-[600px]:pt-[80px]">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffe0a6]/15 border border-[#ffe0a6]/40 text-[#ffe0a6] text-xs font-bold mb-2">
              <FontAwesomeIcon icon={faWandMagicSparkles} />
              <span>Mood Finder</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              What Should I Watch Today?
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              Pick a mood below and jump straight into top-rated anime matching
              your vibe.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="px-4 py-2 rounded-xl bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs sm:text-sm flex items-center gap-2 transition"
          >
            <FontAwesomeIcon icon={faPlay} />
            <span>Surprise Me</span>
          </button>
        </div>

        {/* Mood Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {MOODS.map((m) => {
            const selected = m.key === activeMood;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setActiveMood(m.key)}
                className={`p-4 rounded-xl border text-left flex flex-col gap-1.5 transition ${
                  selected
                    ? "bg-[#ffe0a6]/15 border-[#ffe0a6] text-white"
                    : "bg-[#14141f] border-white/10 text-gray-300 hover:bg-white/5"
                }`}
              >
                <FontAwesomeIcon
                  icon={m.icon}
                  className={`text-lg ${
                    selected ? "text-[#ffe0a6]" : "text-gray-400"
                  }`}
                />
                <p className="text-sm font-bold">{m.label}</p>
                <p className="text-[11px] text-gray-400 leading-snug">
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Results */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <BouncingLoader />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {recommendations.map((anime) => (
              <Link
                key={anime.id}
                to={`/detail/${anime.id}`}
                className="group bg-[#14141f] border border-white/10 hover:border-[#ffe0a6]/60 rounded-xl overflow-hidden flex flex-col transition"
              >
                <div className="relative aspect-[3/4] bg-[#1c1d2b] overflow-hidden">
                  <img
                    src={anime.poster || "/404.png"}
                    alt={anime.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {anime.tvInfo?.rating && (
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-[#ffe0a6] text-[10px] font-bold">
                      ★ {anime.tvInfo.rating}
                    </span>
                  )}
                </div>
                <div className="p-2.5 flex flex-col gap-1">
                  <p className="text-xs font-bold text-white line-clamp-2 group-hover:text-[#ffe0a6] transition">
                    {anime.title}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {anime.tvInfo?.showType || "TV"}
                    {anime.tvInfo?.sub ? ` • ${anime.tvInfo.sub} eps` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
