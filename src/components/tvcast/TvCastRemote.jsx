/* eslint-disable react/prop-types */
import { useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBackward,
  faCheck,
  faCircleInfo,
  faCopy,
  faExternalLinkAlt,
  faForward,
  faPause,
  faPlay,
  faPowerOff,
  faTv,
} from "@fortawesome/free-solid-svg-icons";

export default function TvCastRemote({
  session,
  animeInfo,
  episodeNum,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onTogglePlayPause,
  onSwitchServerType,
  onDisconnect,
}) {
  const [copied, setCopied] = useState(false);

  if (!session) return null;

  const tvUrl = `${window.location.origin}/tv/${session.code}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(
    tvUrl
  )}`;
  const isPaused = session.action === "pause";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tvUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#121320] via-[#0e0f18] to-[#181528] text-white p-3.5 sm:p-6 flex flex-col justify-between gap-4">
      {/* Top Status & Info */}
      <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {animeInfo?.poster && (
            <img
              src={animeInfo.poster}
              alt={animeInfo.title}
              className="w-10 h-14 rounded-lg object-cover border border-white/15 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ffe0a6]/15 border border-[#ffe0a6]/40 text-[#ffe0a6] text-[10.5px] font-bold whitespace-nowrap">
                <FontAwesomeIcon icon={faTv} />
                <span>Playing on TV</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap ${
                  session.connected
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : "bg-amber-500/15 text-amber-300 border border-amber-400/30"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    session.connected
                      ? "bg-emerald-400"
                      : "bg-amber-400 animate-pulse"
                  }`}
                />
                {session.connected ? "TV Connected" : "Waiting for TV..."}
              </span>
            </div>
            <p className="text-sm sm:text-base font-bold text-white truncate mt-1">
              {animeInfo?.title || session.title}
            </p>
            <p className="text-xs text-gray-400">
              Episode {episodeNum || session.episodeNum || 1} •{" "}
              <span className="uppercase text-[#ffe0a6] font-semibold">
                {session.serverType || "sub"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/tv-guide"
            title="TV Cast Guide"
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-[#ffe0a6] text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={faCircleInfo} />
            <span className="hidden sm:inline">Guide</span>
          </Link>
          <button
            type="button"
            onClick={onDisconnect}
            className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={faPowerOff} />
            <span>Stop Cast</span>
          </button>
        </div>
      </div>

      {/* Center Pairing Code + QR */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5 bg-white/[0.03] border border-white/10 rounded-xl p-3.5 sm:p-4">
        <img
          src={qrUrl}
          alt="TV Cast QR Code"
          className="w-[96px] h-[96px] sm:w-[104px] sm:h-[104px] rounded-lg bg-white p-1.5 shrink-0"
        />
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-2">
          <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
            Open <span className="text-white">/tv</span> on your TV &amp; enter
            code
          </p>
          <div className="text-2xl sm:text-4xl font-extrabold tracking-[0.18em] sm:tracking-[0.25em] text-[#ffe0a6] tabular-nums">
            {session.code}
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
              <span>{copied ? "Copied!" : "Copy TV Link"}</span>
            </button>
            <a
              href={tvUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1 rounded-md bg-[#ffe0a6]/15 hover:bg-[#ffe0a6]/25 text-[#ffe0a6] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FontAwesomeIcon icon={faExternalLinkAlt} />
              <span>Open TV Screen</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Mobile Remote Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!canPrev}
            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={faBackward} />
            <span>Prev Ep</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            className="px-4 py-2 rounded-lg bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={isPaused ? faPlay : faPause} />
            <span>{isPaused ? "Play on TV" : "Pause TV"}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!canNext}
            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <span>Next Ep</span>
            <FontAwesomeIcon icon={faForward} />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {["sub", "dub"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onSwitchServerType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition border ${
                (session.serverType || "sub") === type
                  ? "bg-[#ffe0a6] text-black border-[#ffe0a6]"
                  : "bg-white/5 text-gray-300 border-white/10 hover:bg-white/10"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
