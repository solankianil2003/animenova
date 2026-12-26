import { useLanguage } from "@/src/context/LanguageContext";
import {
  faAngleDown,
  faCirclePlay,
  faList,
  faCheck,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, useEffect, useRef } from "react";
import "./Episodelist.css";

function Episodelist({
  episodes,
  onEpisodeClick,
  currentEpisode,
  totalEpisodes,
  watchedIds = new Set(),
}) {
  const { language } = useLanguage();
  const listContainerRef = useRef(null);
  const activeEpisodeRef = useRef(null);
  const dropDownRef = useRef(null);

  const [showDropDown, setShowDropDown] = useState(false);
  const [selectedRange, setSelectedRange] = useState([1, 100]);
  const [activeRange, setActiveRange] = useState("1-100");
  const [searchedEpisode, setSearchedEpisode] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [hideFillers, setHideFillers] = useState(false);

  const hasFillers = Boolean(episodes?.some((ep) => ep?.filler));
  const visibleEpisodes = hideFillers
    ? (episodes || []).filter((ep) => !ep?.filler)
    : episodes || [];

  const activeEpisodeObj = episodes?.find(
    (item) => item?.id.match(/ep=(\d+)/)?.[1] === currentEpisode
  );
  const currentEpisodeNum = activeEpisodeObj?.episode_no || null;

  const scrollToActiveEpisode = () => {
    if (activeEpisodeRef.current && listContainerRef.current) {
      const container = listContainerRef.current;
      const activeEpisode = activeEpisodeRef.current;
      const containerTop = container.getBoundingClientRect().top;
      const containerHeight = container.clientHeight;
      const activeEpisodeTop = activeEpisode.getBoundingClientRect().top;
      const activeEpisodeHeight = activeEpisode.clientHeight;
      const offset = activeEpisodeTop - containerTop;
      container.scrollTop =
        container.scrollTop +
        offset -
        containerHeight / 2 +
        activeEpisodeHeight / 2;
    }
  };

  useEffect(() => {
    scrollToActiveEpisode();
  }, [currentEpisode, selectedRange]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropDownRef.current && !dropDownRef.current.contains(event.target)) {
        setShowDropDown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function findRangeForEpisode(episodeNumber) {
    const step = 100;
    const start = Math.floor((episodeNumber - 1) / step) * step + 1;
    const end = Math.min(start + step - 1, totalEpisodes);
    return [start, end];
  }

  function generateRangeOptions(total) {
    const ranges = [];
    const step = 100;
    for (let i = 0; i < total; i += step) {
      const start = i + 1;
      const end = Math.min(i + step, total);
      ranges.push(`${start}-${end}`);
    }
    return ranges;
  }

  useEffect(() => {
    if (currentEpisodeNum && totalEpisodes > 100) {
      if (
        currentEpisodeNum < selectedRange[0] ||
        currentEpisodeNum > selectedRange[1]
      ) {
        const newRange = findRangeForEpisode(currentEpisodeNum);
        setSelectedRange(newRange);
        setActiveRange(`${newRange[0]}-${newRange[1]}`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEpisodeNum, totalEpisodes]);

  function handleSearchChange(e) {
    const value = e.target.value;
    setSearchInput(value);

    if (value.trim() === "") {
      if (currentEpisodeNum) {
        const newRange = findRangeForEpisode(currentEpisodeNum);
        setSelectedRange(newRange);
        setActiveRange(`${newRange[0]}-${newRange[1]}`);
      }
      setSearchedEpisode(null);
      return;
    }

    const num = parseInt(value, 10);
    if (!isNaN(num)) {
      const foundEpisode = episodes?.find(
        (item, idx) => Number(item?.episode_no || idx + 1) === num
      );
      if (foundEpisode) {
        const newRange = findRangeForEpisode(num);
        setSelectedRange(newRange);
        setActiveRange(`${newRange[0]}-${newRange[1]}`);
        setSearchedEpisode(foundEpisode.id);
        return;
      }
    }
    setSearchedEpisode(null);
  }

  const handleRangeSelect = (range) => {
    const [start, end] = range.split("-").map(Number);
    setSelectedRange([start, end]);
    setActiveRange(range);
    setShowDropDown(false);
  };

  return (
    <div className="relative flex flex-col w-full h-full bg-[#14141f] text-white">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 flex flex-col gap-2.5 px-3.5 py-3 bg-[#181826] border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold tracking-wide text-white flex items-center gap-1.5 whitespace-nowrap">
            <span>List of episodes</span>
            {episodes?.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[11px] font-semibold text-[#ffe0a6]">
                {visibleEpisodes.length}
              </span>
            )}
          </h2>
          {totalEpisodes > 100 && (
            <div className="relative shrink-0" ref={dropDownRef}>
              <button
                type="button"
                onClick={() => setShowDropDown((prev) => !prev)}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-gray-200 whitespace-nowrap transition"
              >
                <FontAwesomeIcon icon={faList} className="text-[#ffe0a6]" />
                <span>
                  {selectedRange[0]}-{selectedRange[1]}
                </span>
                <FontAwesomeIcon icon={faAngleDown} className="text-[10px]" />
              </button>
              {showDropDown && (
                <div className="absolute right-0 top-full mt-1.5 z-30 bg-[#1e1e2e] border border-white/15 w-[140px] max-h-[220px] overflow-y-auto rounded-lg shadow-xl">
                  {generateRangeOptions(totalEpisodes).map((item, index) => (
                    <button
                      type="button"
                      key={index}
                      onClick={() => handleRangeSelect(item)}
                      className={`w-full text-left px-3 py-2 text-[12px] font-medium flex justify-between items-center transition ${
                        item === activeRange
                          ? "bg-[#ffe0a6] text-black font-bold"
                          : "text-gray-200 hover:bg-white/10"
                      }`}
                    >
                      <span>EPS: {item}</span>
                      {item === activeRange && <FontAwesomeIcon icon={faCheck} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Search + Hide Fillers row */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-2 bg-[#0e0e16] border border-white/10 focus-within:border-[#ffe0a6]/60 rounded-lg px-2.5 py-1.5 transition">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="text-[11px] text-gray-400 shrink-0"
            />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Find ep number..."
              className="w-full min-w-0 bg-transparent focus:outline-none text-[12px] text-white placeholder:text-gray-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearchedEpisode(null);
                }}
                className="text-gray-400 hover:text-white text-xs font-bold px-1 shrink-0"
                aria-label="Clear episode search"
              >
                ×
              </button>
            )}
          </div>
          {hasFillers && (
            <button
              type="button"
              onClick={() => setHideFillers((prev) => !prev)}
              className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                hideFillers
                  ? "bg-[#ffe0a6] text-black border-[#ffe0a6]"
                  : "bg-amber-500/10 text-amber-300 border-amber-400/30 hover:bg-amber-500/20"
              }`}
              title="Hide filler episodes"
            >
              {hideFillers ? "Fillers Hidden" : "Hide Fillers"}
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Episode List / Grid */}
      <div
        ref={listContainerRef}
        className="flex-1 w-full overflow-y-auto min-h-0"
      >
        {totalEpisodes > 30 ? (
          <div className="p-3 grid grid-cols-5 gap-1.5 max-[1279px]:grid-cols-10 max-[860px]:grid-cols-8 max-[575px]:grid-cols-6 max-[400px]:grid-cols-5">
            {visibleEpisodes
              .slice(selectedRange[0] - 1, selectedRange[1])
              .map((item, index) => {
                const episodeNumber = item?.id.match(/ep=(\d+)/)?.[1];
                const isActive = currentEpisode === episodeNumber;
                const isWatched = watchedIds.has(String(episodeNumber));
                const isSearched = searchedEpisode === item?.id;
                const epLabel = item?.episode_no || index + selectedRange[0];

                return (
                  <button
                    type="button"
                    key={item?.id}
                    ref={isActive ? activeEpisodeRef : null}
                    title={`${
                      language === "EN" ? item?.title : item?.japanese_title
                    }${item?.filler ? " (Filler)" : ""}${
                      isWatched ? " ✓ Watched" : ""
                    }`}
                    className={`relative flex items-center justify-center rounded-md h-[34px] text-[12px] font-semibold transition border ${
                      isActive
                        ? "bg-[#ffe0a6] text-black border-[#ffe0a6] font-bold shadow-sm"
                        : item?.filler
                        ? "bg-[#4f3b36] text-amber-200 border-amber-400/20 hover:bg-[#664b44]"
                        : isWatched
                        ? "bg-[#1a2420] text-emerald-300 border-emerald-500/25 hover:bg-[#23322c]"
                        : "bg-[#222233] text-gray-300 border-white/5 hover:bg-[#2d2d44] hover:text-white"
                    } ${isSearched ? "glow-animation ring-2 ring-[#ffe0a6]" : ""}`}
                    onClick={() => {
                      if (episodeNumber) {
                        onEpisodeClick(episodeNumber);
                        setSearchedEpisode(null);
                      }
                    }}
                  >
                    {epLabel}
                    {item?.filler && !isActive && (
                      <span className="absolute bottom-0.5 left-1 text-[8px] font-bold text-amber-300">
                        F
                      </span>
                    )}
                    {isWatched && !isActive && (
                      <span className="absolute top-0.5 right-1 text-[8px] text-emerald-400">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-white/5">
            {visibleEpisodes?.map((item, index) => {
              const episodeNumber = item?.id.match(/ep=(\d+)/)?.[1];
              const isActive = currentEpisode === episodeNumber;
              const isWatched = watchedIds.has(String(episodeNumber));
              const isSearched = searchedEpisode === item?.id;
              const epTitle =
                language === "EN" ? item?.title : item?.japanese_title;

              return (
                <button
                  type="button"
                  key={item?.id}
                  ref={isActive ? activeEpisodeRef : null}
                  onClick={() => {
                    if (episodeNumber) {
                      onEpisodeClick(episodeNumber);
                      setSearchedEpisode(null);
                    }
                  }}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 transition group ${
                    isActive
                      ? "bg-[#ffe0a6]/15 border-l-2 border-[#ffe0a6] text-[#ffe0a6]"
                      : item?.filler
                      ? "bg-amber-500/[0.06] border-l-2 border-amber-400/70 text-amber-100 hover:bg-amber-500/15"
                      : index % 2 === 0
                      ? "bg-[#14141f] text-gray-300 hover:bg-white/5 hover:text-white"
                      : "bg-[#181825] text-gray-300 hover:bg-white/5 hover:text-white"
                  } ${
                    isSearched
                      ? "ring-2 ring-inset ring-[#ffe0a6] bg-[#ffe0a6]/20 text-white"
                      : ""
                  }`}
                >
                  <span
                    className={`min-w-[26px] text-[12px] font-bold tabular-nums ${
                      isActive ? "text-[#ffe0a6]" : "text-gray-400"
                    }`}
                  >
                    {String(item?.episode_no || index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-[13px] font-medium line-clamp-1">
                    {epTitle || `Episode ${index + 1}`}
                  </span>
                  {item?.filler && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold uppercase shrink-0">
                      Filler
                    </span>
                  )}
                  {isWatched && !isActive && (
                    <FontAwesomeIcon
                      icon={faCheck}
                      title="Watched"
                      className="text-[11px] text-emerald-400 shrink-0"
                    />
                  )}
                  {isActive && (
                    <FontAwesomeIcon
                      icon={faCirclePlay}
                      className="text-[15px] text-[#ffe0a6] shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Episodelist;
