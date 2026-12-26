import {
  faBackward,
  faBug,
  faCircleInfo,
  faCompress,
  faExpand,
  faForward,
  faKeyboard,
  faLightbulb,
  faTv,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { openFeedbackModal } from "../feedback/FeedbackWidget";

const TogglePill = ({ label, isActive, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 border transition ${
      isActive
        ? "bg-[#ffe0a6]/15 border-[#ffe0a6]/40 text-[#ffe0a6]"
        : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
    }`}
  >
    <span className="capitalize">{label}</span>
    <span
      className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
        isActive ? "bg-[#ffe0a6] text-black" : "bg-white/10 text-gray-400"
      }`}
    >
      {isActive ? "ON" : "OFF"}
    </span>
  </button>
);

export default function WatchControls({
  autoPlay,
  setAutoPlay,
  autoSkipIntro,
  setAutoSkipIntro,
  autoNext,
  setAutoNext,
  episodeId,
  episodes = [],
  onButtonClick,
  onWatchTogether,
  isExpanded = false,
  setIsExpanded,
  lightsOff = false,
  setLightsOff,
  onCastToTv,
  isCasting = false,
  onToggleShortcuts,
}) {
  const [currentEpisodeIndex, setCurrentEpisodeIndex] = useState(
    episodes?.findIndex(
      (episode) => episode.id.match(/ep=(\d+)/)?.[1] === episodeId
    )
  );

  useEffect(() => {
    if (episodes?.length > 0) {
      const newIndex = episodes.findIndex(
        (episode) => episode.id.match(/ep=(\d+)/)?.[1] === episodeId
      );
      setCurrentEpisodeIndex(newIndex);
    }
  }, [episodeId, episodes]);

  return (
    <div className="bg-[#14141f] border-t border-white/10 w-full flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
      <div className="flex items-center gap-2 flex-wrap">
        {setIsExpanded && (
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className={`hidden xl:flex px-2.5 py-1 rounded-md text-[12px] font-medium items-center gap-1.5 border transition ${
              isExpanded
                ? "bg-[#ffe0a6]/15 border-[#ffe0a6]/40 text-[#ffe0a6]"
                : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <FontAwesomeIcon icon={isExpanded ? faCompress : faExpand} />
            <span>{isExpanded ? "Collapse" : "Expand"}</span>
          </button>
        )}
        <TogglePill
          label="Auto Play"
          isActive={autoPlay}
          onClick={() => setAutoPlay((prev) => !prev)}
        />
        <TogglePill
          label="Auto Next"
          isActive={autoNext}
          onClick={() => setAutoNext((prev) => !prev)}
        />
        <TogglePill
          label="Auto Skip"
          isActive={autoSkipIntro}
          onClick={() => setAutoSkipIntro((prev) => !prev)}
        />
        {setLightsOff && (
          <button
            type="button"
            onClick={() => setLightsOff((prev) => !prev)}
            className={`px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 border transition ${
              lightsOff
                ? "bg-[#ffe0a6]/15 border-[#ffe0a6]/40 text-[#ffe0a6]"
                : "bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <FontAwesomeIcon icon={faLightbulb} />
            <span>{lightsOff ? "Light On" : "Light"}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (currentEpisodeIndex > 0) {
                onButtonClick(
                  episodes[currentEpisodeIndex - 1].id.match(/ep=(\d+)/)?.[1]
                );
              }
            }}
            disabled={currentEpisodeIndex <= 0}
            className="px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            <FontAwesomeIcon icon={faBackward} className="text-[11px]" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentEpisodeIndex < episodes?.length - 1) {
                onButtonClick(
                  episodes[currentEpisodeIndex + 1].id.match(/ep=(\d+)/)?.[1]
                );
              }
            }}
            disabled={currentEpisodeIndex >= episodes?.length - 1}
            className="px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            <span>Next</span>
            <FontAwesomeIcon icon={faForward} className="text-[11px]" />
          </button>
        </div>
        {onCastToTv && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onCastToTv}
              className={`px-3 py-1 rounded-md text-[12px] font-semibold flex items-center gap-1.5 border transition ${
                isCasting
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                  : "bg-white/5 border-white/10 text-gray-200 hover:bg-[#ffe0a6]/15 hover:border-[#ffe0a6]/40 hover:text-[#ffe0a6]"
              }`}
            >
              <FontAwesomeIcon icon={faTv} />
              <span>{isCasting ? "Casting to TV" : "Cast to TV"}</span>
            </button>
            <Link
              to="/tv-guide"
              title="How to Cast to TV (Guide)"
              className="w-7 h-7 rounded-md bg-white/5 hover:bg-[#ffe0a6]/20 border border-white/10 text-gray-300 hover:text-[#ffe0a6] flex items-center justify-center text-xs transition"
              aria-label="How to Cast to TV guide"
            >
              <FontAwesomeIcon icon={faCircleInfo} />
            </Link>
          </div>
        )}
        {onWatchTogether && (
          <button
            type="button"
            onClick={onWatchTogether}
            className="px-3 py-1 rounded-md text-[12px] font-semibold flex items-center gap-1.5 bg-[#ffe0a6] text-black hover:bg-[#ffd27d] transition"
          >
            <FontAwesomeIcon icon={faUsers} />
            <span>Watch Together</span>
          </button>
        )}
        <button
          type="button"
          onClick={openFeedbackModal}
          title="Report broken episode or server"
          className="px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 bg-white/5 hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/40 text-gray-300 hover:text-rose-300 transition"
        >
          <FontAwesomeIcon icon={faBug} />
          <span className="hidden sm:inline">Report</span>
        </button>
        {onToggleShortcuts && (
          <button
            type="button"
            onClick={onToggleShortcuts}
            title="Keyboard Shortcuts (?)"
            className="hidden sm:flex w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-gray-300 hover:text-[#ffe0a6] items-center justify-center text-xs transition"
          >
            <FontAwesomeIcon icon={faKeyboard} />
          </button>
        )}
      </div>
    </div>
  );
}
