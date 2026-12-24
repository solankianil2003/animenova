import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClosedCaptioning,
  faFilter,
  faList,
  faMicrophone,
  faPlay,
  faSearch,
  faTh,
  faThLarge,
} from "@fortawesome/free-solid-svg-icons";
import PageSlider from "@/src/components/pageslider/PageSlider";
import CategoryCardLoader from "@/src/components/Loader/CategoryCard.loader";
import SidecardLoader from "@/src/components/Loader/Sidecard.loader";
import Qtip from "@/src/components/qtip/Qtip";
import { useHomeInfo } from "@/src/context/HomeInfoContext";
import {
  fetchAnikotoSearchPool,
  mapAnikotoCardItem,
  mapScrapedAnikotoItem,
} from "@/src/utils/anikotoSeries.utils";

const GENRE_OPTIONS = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Isekai",
  "Magic",
  "Mecha",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Shounen",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];

const SEASON_OPTIONS = ["Spring", "Summer", "Fall", "Winter"];
const YEAR_OPTIONS = Array.from({ length: 15 }, (_, i) => String(2026 - i));
const RATING_OPTIONS = ["G", "PG", "PG-13", "R", "R+", "Rx"];
const SOURCE_OPTIONS = [
  { value: "manga", label: "Manga" },
  { value: "light_novel", label: "Light Novel" },
  { value: "original", label: "Original" },
  { value: "novel", label: "Novel" },
  { value: "web_manga", label: "Web Manga" },
];

export default function Filter() {
  const navigate = useNavigate();
  const { homeInfo, homeInfoLoading } = useHomeInfo();
  const [searchParams, setSearchParams] = useSearchParams();

  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [genre, setGenre] = useState(searchParams.get("genre") || "");
  const [season, setSeason] = useState(searchParams.get("season") || "");
  const [year, setYear] = useState(searchParams.get("year") || "");
  const [type, setType] = useState(searchParams.get("type") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [language, setLanguage] = useState(searchParams.get("language") || "");
  const [rating, setRating] = useState(searchParams.get("rating") || "");
  const [source, setSource] = useState(searchParams.get("source") || "");
  const [epRange, setEpRange] = useState(searchParams.get("epRange") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "default");
  const [viewMode, setViewMode] = useState("grid"); // grid | compact | list

  const [hoveredIdx, setHoveredIdx] = useState(null);
  const page = parseInt(searchParams.get("page"), 10) || 1;

  const [results, setResults] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const runFilter = async () => {
      setLoading(true);
      try {
        const qKeyword = searchParams.get("keyword") || "";
        const qGenre = searchParams.get("genre") || "";
        const qSeason = searchParams.get("season") || "";
        const qYear = searchParams.get("year") || "";
        const qType = searchParams.get("type") || "";
        const qStatus = searchParams.get("status") || "";
        const qLang = searchParams.get("language") || "";
        const qRating = searchParams.get("rating") || "";
        const qSource = searchParams.get("source") || "";
        const qEpRange = searchParams.get("epRange") || "";
        const qSort = searchParams.get("sort") || "default";
        const qPage = parseInt(searchParams.get("page"), 10) || 1;

        const onlyKeyword =
          qKeyword &&
          !qGenre &&
          !qSeason &&
          !qYear &&
          !qType &&
          !qStatus &&
          !qLang &&
          !qRating &&
          !qSource &&
          !qEpRange &&
          qSort === "default";

        if (onlyKeyword) {
          try {
            const res = await axios.get(
              `/anikoto-web/filter?keyword=${encodeURIComponent(
                qKeyword
              )}&page=${qPage}`
            );
            const list = res?.data?.data || [];
            if (active && list.length > 0) {
              setResults(list.map((item, idx) => mapScrapedAnikotoItem(item, idx)));
              setTotalPages(res?.data?.totalPages || 1);
              setLoading(false);
              return;
            }
          } catch {
            // fall through to pool
          }
        }

        const pool = await fetchAnikotoSearchPool();
        let filtered = [...pool];

        if (qKeyword.trim()) {
          const kw = qKeyword.trim().toLowerCase();
          filtered = filtered.filter((item) =>
            `${item.title} ${item.alternative} ${item.titles} ${item.native}`
              .toLowerCase()
              .includes(kw)
          );
        }
        if (qGenre) {
          filtered = filtered.filter((item) =>
            (item.terms_by_type?.genre || []).some(
              (g) => g.toLowerCase() === qGenre.toLowerCase()
            )
          );
        }
        if (qSeason) {
          filtered = filtered.filter(
            (item) => (item.season || "").toLowerCase() === qSeason.toLowerCase()
          );
        }
        if (qYear) {
          filtered = filtered.filter(
            (item) => String(item.year || "") === String(qYear)
          );
        }
        if (qType) {
          filtered = filtered.filter((item) =>
            (item.terms_by_type?.type || []).some(
              (t) => t.toLowerCase() === qType.toLowerCase()
            )
          );
        }
        if (qStatus) {
          filtered = filtered.filter(
            (item) => (item.status || "").toLowerCase() === qStatus.toLowerCase()
          );
        }
        if (qLang === "sub") {
          filtered = filtered.filter((item) => Number(item.is_sub) > 0);
        } else if (qLang === "dub") {
          filtered = filtered.filter((item) => Number(item.is_dub) > 0);
        }
        if (qRating) {
          filtered = filtered.filter((item) =>
            (item.rating || "").toUpperCase().startsWith(qRating.toUpperCase())
          );
        }
        if (qSource) {
          filtered = filtered.filter(
            (item) => (item.source || "").toLowerCase() === qSource.toLowerCase()
          );
        }
        if (qEpRange) {
          filtered = filtered.filter((item) => {
            const eps = Number(item.is_sub || item.episodes || 0);
            if (qEpRange === "1-12") return eps >= 1 && eps <= 12;
            if (qEpRange === "13-24") return eps >= 13 && eps <= 24;
            if (qEpRange === "25+") return eps >= 25;
            return true;
          });
        }

        if (qSort === "score") {
          filtered.sort(
            (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)
          );
        } else if (qSort === "title") {
          filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        }

        const perPage = 24;
        const pages = Math.max(1, Math.ceil(filtered.length / perPage));
        const start = (qPage - 1) * perPage;
        const paged = filtered
          .slice(start, start + perPage)
          .map((item, idx) => mapAnikotoCardItem(item, start + idx));

        if (active) {
          setResults(paged);
          setTotalPages(pages);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    runFilter();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const topRatedList = useMemo(() => {
    const list = homeInfo?.most_popular || [];
    return list.slice(0, 10);
  }, [homeInfo]);

  const applyFilters = (e) => {
    if (e) e.preventDefault();
    const next = {};
    if (keyword.trim()) next.keyword = keyword.trim();
    if (genre) next.genre = genre;
    if (season) next.season = season;
    if (year) next.year = year;
    if (type) next.type = type;
    if (status) next.status = status;
    if (language) next.language = language;
    if (rating) next.rating = rating;
    if (source) next.source = source;
    if (epRange) next.epRange = epRange;
    if (sort && sort !== "default") next.sort = sort;
    next.page = "1";
    setSearchParams(next);
  };

  const resetFilters = () => {
    setKeyword("");
    setGenre("");
    setSeason("");
    setYear("");
    setType("");
    setStatus("");
    setLanguage("");
    setRating("");
    setSource("");
    setEpRange("");
    setSort("default");
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    const next = Object.fromEntries(searchParams.entries());
    next.page = String(newPage);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectCls =
    "bg-[#2B2A3C] text-gray-200 text-xs rounded-lg px-3 py-2.5 outline-none border border-white/10 focus:border-[#ffe0a6] w-full";

  return (
    <div className="min-h-[85vh] w-full px-6 pt-[96px] pb-16 text-white max-[600px]:px-4 max-[600px]:pt-[80px]">
      <div className="grid grid-cols-[minmax(0,75%),minmax(0,25%)] gap-x-6 max-[1200px]:flex max-[1200px]:flex-col max-[1200px]:gap-y-10">
        {/* Left Main Column */}
        <div>
          <h1 className="text-2xl font-bold text-white mb-5">
            Browse &amp; Filter
          </h1>

          {/* Compact 6-Column Filter Grid (anikoto.cz/filter style) */}
          <form onSubmit={applyFilters} className="mb-6 flex flex-col gap-3">
            <div className="grid grid-cols-6 gap-2.5 max-[1024px]:grid-cols-3 max-[540px]:grid-cols-2">
              <div className="relative">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Search..."
                  className="bg-[#2B2A3C] text-white text-xs rounded-lg pl-8 pr-2.5 py-2.5 outline-none border border-white/10 focus:border-[#ffe0a6] w-full"
                />
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-2.5 top-3 text-gray-400 text-xs"
                />
              </div>

              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className={selectCls}
              >
                <option value="">Select genre</option>
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <select
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className={selectCls}
              >
                <option value="">Select season</option>
                {SEASON_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className={selectCls}
              >
                <option value="">Select year</option>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className={selectCls}
              >
                <option value="">Select type</option>
                <option value="TV">TV</option>
                <option value="Movie">Movie</option>
                <option value="OVA">OVA</option>
                <option value="ONA">ONA</option>
                <option value="Special">Special</option>
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={selectCls}
              >
                <option value="">Select status</option>
                <option value="Currently Airing">Currently Airing</option>
                <option value="Finished Airing">Finished Airing</option>
                <option value="Not yet aired">Not Yet Aired</option>
              </select>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={selectCls}
              >
                <option value="">Select language</option>
                <option value="sub">Subbed</option>
                <option value="dub">Dubbed</option>
              </select>

              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className={selectCls}
              >
                <option value="">Select rating</option>
                {RATING_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className={selectCls}
              >
                <option value="">Select source</option>
                {SOURCE_OPTIONS.map((src) => (
                  <option key={src.value} value={src.value}>
                    {src.label}
                  </option>
                ))}
              </select>

              <select
                value={epRange}
                onChange={(e) => setEpRange(e.target.value)}
                className={selectCls}
              >
                <option value="">Episode range</option>
                <option value="1-12">1–12 eps</option>
                <option value="13-24">13–24 eps</option>
                <option value="25+">25+ eps</option>
              </select>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className={selectCls}
              >
                <option value="default">Default</option>
                <option value="score">Score</option>
                <option value="title">Title (A-Z)</option>
              </select>

              <button
                type="button"
                onClick={resetFilters}
                className="bg-[#2B2A3C] hover:bg-[#373646] text-gray-300 text-xs font-semibold rounded-lg px-3 py-2.5 border border-white/10 transition"
              >
                Reset filters
              </button>
            </div>

            {/* Action Row: Filter button left, View toggle icons right */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="submit"
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-5 py-2 rounded-lg flex items-center gap-2 transition"
              >
                <FontAwesomeIcon icon={faFilter} />
                Filter
              </button>

              <div className="flex items-center gap-1 bg-[#2B2A3C] p-1 rounded-lg border border-white/10">
                {[
                  { key: "grid", icon: faThLarge, title: "Grid view" },
                  { key: "compact", icon: faTh, title: "Compact grid" },
                  { key: "list", icon: faList, title: "List view" },
                ].map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    title={v.title}
                    onClick={() => setViewMode(v.key)}
                    className={`w-7 h-7 rounded flex items-center justify-center text-xs transition ${
                      viewMode === v.key
                        ? "bg-[#ffe0a6] text-black"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <FontAwesomeIcon icon={v.icon} />
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Results */}
          {loading ? (
            <CategoryCardLoader />
          ) : results.length === 0 ? (
            <div className="bg-[#2B2A3C] rounded-xl p-12 text-center text-gray-300">
              No anime matched those filters. Try clearing some filters.
            </div>
          ) : viewMode === "list" ? (
            <div className="flex flex-col gap-3">
              {results.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="bg-[#2B2A3C] hover:bg-[#323146] rounded-xl p-3 flex items-center gap-4 border border-white/10 transition"
                >
                  <img
                    src={item.poster || "/404.png"}
                    alt={item.title}
                    onClick={() => navigate(`/detail/${item.id}`)}
                    className="w-14 h-20 object-cover rounded-lg cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/detail/${item.id}`}
                      className="font-bold text-sm text-white hover:text-[#ffe0a6] line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-1.5 text-xs">
                      <span className="bg-[#201F31] text-gray-200 px-2 py-0.5 rounded font-semibold">
                        {item.tvInfo?.showType || "TV"}
                      </span>
                      {item.tvInfo?.sub && (
                        <span className="bg-[#B0E3AF] text-black px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                          <FontAwesomeIcon icon={faClosedCaptioning} />
                          {item.tvInfo.sub}
                        </span>
                      )}
                      {item.tvInfo?.dub && (
                        <span className="bg-[#B9E7FF] text-black px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                          <FontAwesomeIcon icon={faMicrophone} />
                          {item.tvInfo.dub}
                        </span>
                      )}
                    </div>
                  </div>
                  <Link
                    to={`/watch/${item.id}`}
                    className="bg-[#ffe0a6] text-black text-xs font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shrink-0"
                  >
                    <FontAwesomeIcon icon={faPlay} className="text-[10px]" />
                    Watch
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`grid gap-x-3 gap-y-6 ${
                viewMode === "compact"
                  ? "grid-cols-8 max-[1400px]:grid-cols-6 max-[900px]:grid-cols-4 max-[540px]:grid-cols-3"
                  : "grid-cols-6 max-[1400px]:grid-cols-4 max-[768px]:grid-cols-3 max-[480px]:grid-cols-2"
              }`}
            >
              {results.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex flex-col gap-2 relative"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div
                    onClick={() => navigate(`/detail/${item.id}`)}
                    className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#191826] cursor-pointer group"
                  >
                    <img
                      src={item.poster || "/404.png"}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {item.adultContent && (
                      <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                        18+
                      </span>
                    )}

                    {/* Bottom docked dark bar on poster */}
                    <div className="absolute inset-x-0 bottom-0 bg-black/80 backdrop-blur-sm px-2 py-1.5 flex items-center justify-between gap-1 text-[11px]">
                      <div className="flex items-center gap-1">
                        {item.tvInfo?.sub && (
                          <span className="bg-[#B0E3AF] text-black font-bold px-1.5 py-[1px] rounded flex items-center gap-1">
                            <FontAwesomeIcon
                              icon={faClosedCaptioning}
                              className="text-[10px]"
                            />
                            {item.tvInfo.sub}
                          </span>
                        )}
                        {item.tvInfo?.dub && (
                          <span className="bg-[#B9E7FF] text-black font-bold px-1.5 py-[1px] rounded flex items-center gap-1">
                            <FontAwesomeIcon
                              icon={faMicrophone}
                              className="text-[10px]"
                            />
                            {item.tvInfo.dub}
                          </span>
                        )}
                      </div>
                      <span className="text-gray-200 font-semibold text-[11px] uppercase">
                        {item.tvInfo?.showType || "TV"}
                      </span>
                    </div>
                  </div>

                  {hoveredIdx === idx && window.innerWidth > 1024 && (
                    <div className="absolute left-full top-0 ml-2 z-[100000]">
                      <Qtip id={item.id} />
                    </div>
                  )}

                  {/* Title only below poster (anikoto.cz/filter style) */}
                  <Link
                    to={`/detail/${item.id}`}
                    className="text-xs font-semibold text-white hover:text-[#ffe0a6] line-clamp-2 leading-snug transition"
                  >
                    {item.title}
                  </Link>
                </div>
              ))}
            </div>
          )}

          <PageSlider
            page={page}
            totalPages={totalPages}
            handlePageChange={handlePageChange}
          />
        </div>

        {/* Right Sidebar: Top rated anime */}
        <div className="w-full">
          <h2 className="text-xl font-bold text-[#ffe0a6] mb-5">
            Top rated anime
          </h2>
          {homeInfoLoading && !homeInfo ? (
            <SidecardLoader />
          ) : (
            <div className="flex flex-col gap-2.5">
              {topRatedList.map((item, idx) => (
                <Link
                  key={`${item.id}-${idx}`}
                  to={`/detail/${item.id}`}
                  className="bg-[#2B2A3C] hover:bg-[#373646] rounded-xl p-2.5 flex items-center gap-3 border border-white/5 transition group"
                >
                  <img
                    src={item.poster || "/404.png"}
                    alt={item.title}
                    className="w-12 h-16 object-cover rounded-lg shrink-0 bg-[#191826]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white group-hover:text-[#ffe0a6] line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1.5 flex-wrap">
                      {item.tvInfo?.rating && (
                        <span className="text-[#ffe0a6] font-semibold">
                          ★ {item.tvInfo.rating}
                        </span>
                      )}
                      <span>/</span>
                      <span>{item.tvInfo?.showType || "TV"}</span>
                      {item.tvInfo?.duration &&
                        !item.tvInfo.duration.startsWith("★") && (
                          <>
                            <span>/</span>
                            <span>{item.tvInfo.duration}</span>
                          </>
                        )}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
