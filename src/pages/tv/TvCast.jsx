import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faClosedCaptioning,
  faCompress,
  faDownload,
  faExpand,
  faGlobe,
  faMicrophone,
  faPause,
  faPlay,
  faTv,
} from "@fortawesome/free-solid-svg-icons";
import {
  connectTvCastClient,
  getTvCastSession,
  subscribeTvCastUpdates,
} from "@/src/utils/tvCast.utils";
import IframePlayer from "@/src/components/player/IframePlayer";
import Player from "@/src/components/player/Player";
import { useWatch } from "@/src/hooks/useWatch";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";
import { updatePageSeo } from "@/src/utils/seo.utils";

function TvPlayerStage({ session, onExit }) {
  const {
    buffering,
    streamInfo,
    streamUrl,
    animeInfo,
    episodes,
    intro,
    outro,
    subtitles,
    thumbnail,
    activeEpisodeNum,
    episodeId,
    setEpisodeId,
    activeServerType,
    setActiveServerType,
    activeServerName,
    setActiveServerName,
  } = useWatch(session.slugId || session.animeId, session.episodeId);

  const stageRef = useRef(null);
  const [isTvFullscreen, setIsTvFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsTvFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleTvFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen permission error
    }
  };

  // Sync incoming remote episode/server changes from mobile
  useEffect(() => {
    if (session.episodeId && session.episodeId !== episodeId) {
      setEpisodeId(session.episodeId);
    }
  }, [session.episodeId, episodeId, setEpisodeId]);

  useEffect(() => {
    if (session.serverType && session.serverType !== activeServerType) {
      setActiveServerType(session.serverType);
    }
  }, [session.serverType, activeServerType, setActiveServerType]);

  useEffect(() => {
    if (session.serverName && session.serverName !== activeServerName) {
      setActiveServerName(session.serverName);
    }
  }, [session.serverName, activeServerName, setActiveServerName]);

  // Sync play/pause/seek for direct HTML5/Artplayer streams
  useEffect(() => {
    const video = stageRef.current?.querySelector("video");
    if (!video) return;
    if (session.action === "pause" && !video.paused) {
      video.pause();
    } else if (session.action === "play" && video.paused) {
      video.play().catch(() => { });
    }
  }, [session.action, session.commandSeq]);

  const isIframeServer = ["hd-1", "hd-4"].includes(
    (activeServerName || "hd-1").toLowerCase()
  );

  return (
    <div
      ref={stageRef}
      className="fixed inset-0 w-screen h-screen bg-black text-white flex flex-col overflow-hidden"
    >
      {/* Subtle Auto-fade TV Top HUD */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-5 py-3 bg-gradient-to-b from-black/85 via-black/40 to-transparent opacity-80 hover:opacity-100 transition">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ffe0a6] text-black text-xs font-bold shrink-0">
            <FontAwesomeIcon icon={faTv} />
            <span>TV MODE · {session.code}</span>
          </span>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold truncate">
              {session.title}
            </p>
            <p className="text-xs text-gray-300 flex items-center gap-2">
              <span>Episode {session.episodeNum || activeEpisodeNum || 1}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 uppercase text-[#ffe0a6]">
                <FontAwesomeIcon
                  icon={
                    (session.serverType || "sub") === "dub"
                      ? faMicrophone
                      : faClosedCaptioning
                  }
                />
                {session.serverType || "sub"}
              </span>
              {session.action === "pause" && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <FontAwesomeIcon icon={faPause} /> Paused from Mobile
                </span>
              )}
              {session.action === "play" && (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                  <FontAwesomeIcon icon={faPlay} /> Live
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTvFullscreen}
            className="px-3 py-1.5 rounded-lg bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={isTvFullscreen ? faCompress : faExpand} />
            <span>{isTvFullscreen ? "Exit Fullscreen" : "Fullscreen TV"}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Exit TV</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Video Area */}
      <div className="relative flex-1 w-full h-full bg-black">
        {session.action === "pause" && isIframeServer && (
          <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-center p-6">
            <div className="w-16 h-16 rounded-full bg-[#ffe0a6]/20 border border-[#ffe0a6]/50 flex items-center justify-center text-[#ffe0a6] text-2xl">
              <FontAwesomeIcon icon={faPause} />
            </div>
            <p className="text-xl font-bold text-white">Paused from Mobile</p>
            <p className="text-xs text-gray-300">
              Tap &quot;Play on TV&quot; on your mobile remote to resume.
            </p>
          </div>
        )}
        {!buffering ? (
          isIframeServer ? (
            <IframePlayer
              episodeId={episodeId || session.episodeId}
              servertype={activeServerType || session.serverType || "sub"}
              serverName={activeServerName || session.serverName || "HD-1"}
              animeInfo={animeInfo}
              episodeNum={activeEpisodeNum || session.episodeNum}
              episodes={episodes}
              playNext={(id) => setEpisodeId(id)}
              autoNext={true}
            />
          ) : (
            <Player
              streamUrl={streamUrl}
              subtitles={subtitles}
              intro={intro}
              outro={outro}
              serverName={(activeServerName || "").toLowerCase()}
              thumbnail={thumbnail}
              autoSkipIntro={true}
              autoPlay={true}
              autoNext={true}
              episodeId={episodeId || session.episodeId}
              episodes={episodes}
              playNext={(id) => setEpisodeId(id)}
              animeInfo={animeInfo}
              episodeNum={activeEpisodeNum || session.episodeNum}
              streamInfo={streamInfo}
            />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <BouncingLoader />
          </div>
        )}
      </div>
    </div>
  );
}

export default function TvCast() {
  const { code: routeCode } = useParams();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(routeCode || "");
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(routeCode));
  const [installPrompt, setInstallPrompt] = useState(
    () => (typeof window !== "undefined" ? window.__deferredPwaPrompt || null : null)
  );
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [installed, setInstalled] = useState(
    typeof window !== "undefined" &&
    window.matchMedia?.("(display-mode: standalone)").matches
  );

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      window.__deferredPwaPrompt = e;
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      window.__deferredPwaPrompt = null;
      setInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallTvApp = async () => {
    const promptEvent = installPrompt || window.__deferredPwaPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === "accepted") {
        window.__deferredPwaPrompt = null;
        setInstalled(true);
        setInstallPrompt(null);
        setShowInstallHelp(false);
      }
      return;
    }
    setShowInstallHelp((prev) => !prev);
  };

  useEffect(() => {
    updatePageSeo({
      title: routeCode
        ? `Animenova TV · Room ${routeCode}`
        : "Animenova TV — Stream Anime on Your Smart TV",
      description:
        "Pair your Smart TV with your mobile phone using a 6-digit code and watch anime fullscreen on Animenova TV.",
      robots: routeCode ? "noindex, nofollow" : "index, follow",
      canonicalPath: "/tv",
    });
  }, [routeCode]);

  useEffect(() => {
    if (!routeCode) {
      setSession(null);
      setLoading(false);
      return;
    }

    let active = true;
    let receivedPeer = false;

    const handleIncoming = (data) => {
      if (!active) return;
      if (data.action === "stop") {
        setError("Casting stopped from mobile device.");
        setSession(null);
      } else {
        setError("");
        setSession(data);
      }
      setLoading(false);
    };

    const disconnectPeer = connectTvCastClient(routeCode, {
      onSession: (data) => {
        receivedPeer = true;
        handleIncoming(data);
      },
    });

    const loadSession = async () => {
      const data = await getTvCastSession(routeCode, { isTv: true });
      if (!active) return;
      if (data) {
        handleIncoming(data);
      } else if (!receivedPeer) {
        // Give PeerJS a moment to connect across devices before showing error
        setTimeout(() => {
          if (active && !receivedPeer) {
            setError("TV code invalid or expired. Generate a new code from mobile.");
            setLoading(false);
          }
        }, 3500);
      }
    };

    loadSession();
    const interval = setInterval(loadSession, 2500);
    const unsub = subscribeTvCastUpdates(routeCode, handleIncoming);

    return () => {
      active = false;
      clearInterval(interval);
      unsub();
      disconnectPeer();
    };
  }, [routeCode]);

  const handlePairSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setError("Please enter a valid 6-digit TV code.");
      return;
    }
    setError("");
    navigate(`/tv/${cleaned}`);
  };

  if (session) {
    return (
      <TvPlayerStage
        session={session}
        onExit={() => navigate("/home")}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0b0c14] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#14141f] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-[#0b0c14] border border-[#ffe0a6]/40 flex items-center justify-center overflow-hidden shadow-lg">
          <img
            src="/tv-icon-192.png"
            alt="Animenova TV"
            className="w-12 h-12 object-contain"
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">Watch on TV</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1.5">
            Enter the 6-digit code shown on your mobile Watch page to link this
            TV screen.
          </p>
        </div>

        {loading ? (
          <div className="py-6">
            <BouncingLoader />
          </div>
        ) : (
          <form onSubmit={handlePairSubmit} className="w-full flex flex-col gap-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6-digit code"
              className="w-full text-center text-2xl font-bold tracking-[0.4em] bg-[#0b0c14] border border-white/15 focus:border-[#ffe0a6] rounded-xl py-3.5 px-4 text-[#ffe0a6] placeholder:text-gray-600 placeholder:text-sm placeholder:tracking-normal outline-none transition"
            />
            {error && (
              <p className="text-xs text-red-400 font-medium">{error}</p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-sm transition"
            >
              Connect TV
            </button>
          </form>
        )}

        {!installed && (
          <div className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-3.5 flex flex-col gap-2 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#ffe0a6]">
                Save as Animenova TV App
              </p>
              <button
                type="button"
                onClick={handleInstallTvApp}
                className="px-3 py-1.5 rounded-lg bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
              >
                <FontAwesomeIcon icon={faDownload} />
                <span>Install App</span>
              </button>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Tap &quot;Install App&quot; once to save Animenova TV to your TV
              Apps / Home Screen — next time it opens directly here!
            </p>
            {showInstallHelp && (
              <div className="mt-1 p-2.5 rounded-lg bg-[#0b0c14] border border-[#ffe0a6]/30 text-[11px] text-gray-200 leading-relaxed">
                If no popup appeared: click the{" "}
                <strong className="text-[#ffe0a6]">Install icon</strong> in the
                browser address bar, or open browser{" "}
                <strong className="text-white">Menu (⋮) → Save &amp; Share / Add to Home Screen → Install</strong>.
              </div>
            )}
          </div>
        )}

        <Link
          to="/home"
          className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-200 hover:text-[#ffe0a6] flex items-center justify-center gap-2 transition"
        >
          <FontAwesomeIcon icon={faGlobe} className="text-[#ffe0a6]" />
          <span>Open Full Animenova Website →</span>
        </Link>
      </div>
    </div>
  );
}
