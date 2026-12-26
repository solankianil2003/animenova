/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams, Link, useNavigate } from "react-router-dom";
import { useLanguage } from "@/src/context/LanguageContext";
import { useHomeInfo } from "@/src/context/HomeInfoContext";
import { useWatch } from "@/src/hooks/useWatch";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";
import IframePlayer from "@/src/components/player/IframePlayer";
import Episodelist from "@/src/components/episodelist/Episodelist";
import website_name from "@/src/config/website";
import Sidecard from "@/src/components/sidecard/Sidecard";
import CategoryCard from "@/src/components/categorycard/CategoryCard";
import {
  faBell,
  faCheck,
  faClosedCaptioning,
  faClock,
  faEye,
  faMicrophone,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Servers from "@/src/components/servers/Servers";
import CategoryCardLoader from "@/src/components/Loader/CategoryCard.loader";
import { Skeleton } from "@/src/components/ui/Skeleton/Skeleton";
import SidecardLoader from "@/src/components/Loader/Sidecard.loader";
import Voiceactor from "@/src/components/voiceactor/Voiceactor";
import Watchcontrols from "@/src/components/watchcontrols/Watchcontrols";
import useWatchControl from "@/src/hooks/useWatchControl";
import Player from "@/src/components/player/Player";
import { createW2GRoom } from "@/src/utils/watch2gether.utils";
import { useAuth } from "@/src/context/AuthContext";
import WatchlistButton from "@/src/components/watchlist/WatchlistButton";
import QuickRating from "@/src/components/rating/QuickRating";
import ShareBar from "@/src/components/sharebar/ShareBar";
import EpisodeReactions from "@/src/components/reactions/EpisodeReactions";
import {
  Banner728x90Ad,
  NativeBannerAd,
} from "@/src/components/ads/AdsterraAds";
import TvCastRemote from "@/src/components/tvcast/TvCastRemote";
import {
  createTvCastSession,
  disconnectTvCastSession,
  getTvCastSession,
  sendTvCastControl,
  startTvCastHost,
  subscribeTvCastUpdates,
} from "@/src/utils/tvCast.utils";
import {
  formatViewCount,
  recordWatchView,
} from "@/src/utils/viewCounter.utils";
import {
  formatCountdown,
  isReminderSet,
  toggleEpisodeReminder,
} from "@/src/utils/reminders.utils";
import {
  getWatchedEpisodes,
  markEpisodeWatched,
} from "@/src/utils/watchedEpisodes.utils";
import { recordEpisodeWatch } from "@/src/utils/streak.utils";
import { updatePageSeo } from "@/src/utils/seo.utils";

export default function Watch() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id: animeId } = useParams();
  const queryParams = new URLSearchParams(location.search);
  let initialEpisodeId = queryParams.get("ep");
  const [tags, setTags] = useState([]);
  const { language } = useLanguage();
  const { homeInfo } = useHomeInfo();
  const { user, openAuthModal } = useAuth();
  const isFirstSet = useRef(true);
  const playerContainerRef = useRef(null);
  const tvHostRef = useRef(null);
  const [showNextEpisodeSchedule, setShowNextEpisodeSchedule] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [viewCount, setViewCount] = useState(0);
  const [tvSession, setTvSession] = useState(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [countdownText, setCountdownText] = useState(null);
  const [reminded, setReminded] = useState(false);
  const [watchedIds, setWatchedIds] = useState(new Set());
  const [serverNotice, setServerNotice] = useState("");
  const [pendingNextEp, setPendingNextEp] = useState(null);
  const [nextCountdown, setNextCountdown] = useState(5);
  const [hindiServers, setHindiServers] = useState([]);

  const {
    buffering,
    streamInfo,
    streamUrl,
    animeInfo,
    episodes,
    nextEpisodeSchedule,
    animeInfoLoading,
    totalEpisodes,
    isFullOverview,
    intro,
    outro,
    subtitles,
    thumbnail,
    setIsFullOverview,
    activeEpisodeNum,
    seasons,
    episodeId,
    setEpisodeId,
    activeServerId,
    setActiveServerId,
    servers,
    serverLoading,
    activeServerType,
    setActiveServerType,
    activeServerName,
    setActiveServerName,
  } = useWatch(animeId, initialEpisodeId);

  const {
    autoPlay,
    setAutoPlay,
    autoSkipIntro,
    setAutoSkipIntro,
    autoNext,
    setAutoNext,
  } = useWatchControl();

  useEffect(() => {
    let active = true;
    setHindiServers([]);
    if (!animeInfo?.title || !activeEpisodeNum) return undefined;
    fetch(
      `/api/hindi-stream?title=${encodeURIComponent(
        animeInfo.title
      )}&ep=${encodeURIComponent(activeEpisodeNum)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !Array.isArray(data.servers)) return;
        setHindiServers(
          data.servers.map((srv, idx) => ({
            type: "hindi",
            data_id: `hindi-${idx + 1}-${episodeId}`,
            server_id: `hi-${idx + 1}`,
            serverName: srv.label || `Hindi-${idx + 1}`,
            embedUrl: srv.url,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [animeInfo?.title, activeEpisodeNum, episodeId]);

  const mergedServers = useMemo(
    () => [...(servers || []), ...hindiServers],
    [servers, hindiServers]
  );

  const selectedHindiServer = useMemo(
    () => hindiServers.find((s) => s.data_id === activeServerId) || null,
    [hindiServers, activeServerId]
  );

  const scheduleAutoNext = (nextId) => {
    if (!nextId) return;
    const matchEp = episodes?.find(
      (ep) => ep.id.match(/ep=(\d+)/)?.[1] === nextId
    );
    setPendingNextEp({
      id: nextId,
      number: matchEp?.episode_no || (Number(activeEpisodeNum) || 0) + 1,
    });
    setNextCountdown(5);
  };

  useEffect(() => {
    if (!pendingNextEp) return undefined;
    if (nextCountdown <= 0) {
      const targetId = pendingNextEp.id;
      setPendingNextEp(null);
      setEpisodeId(targetId);
      return undefined;
    }
    const timer = setTimeout(() => setNextCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [pendingNextEp, nextCountdown]);

  useEffect(() => {
    setPendingNextEp(null);
    if (episodeId) {
      recordEpisodeWatch();
    }
  }, [episodeId]);

  useEffect(() => {
    if (!episodes || episodes.length === 0) return;

    const isValidEpisode = episodes.some((ep) => {
      const epNumber = ep.id.split("ep=")[1];
      return epNumber === episodeId;
    });

    if (!episodeId || !isValidEpisode) {
      const fallbackId = episodes[0].id.match(/ep=(\d+)/)?.[1];
      if (fallbackId && fallbackId !== episodeId) {
        setEpisodeId(fallbackId);
      }
      return;
    }

    const newUrl = `/watch/${animeId}?ep=${episodeId}`;
    if (isFirstSet.current) {
      navigate(newUrl, { replace: true });
      isFirstSet.current = false;
    } else {
      navigate(newUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, animeId, navigate, episodes]);

  useEffect(() => {
    if (animeInfo) {
      const epText = activeEpisodeNum ? `Episode ${activeEpisodeNum}` : "Online";
      const origin = window.location.origin;
      updatePageSeo({
        title: `Watch ${animeInfo.title} ${epText} Sub/Dub | ${website_name}`,
        description:
          animeInfo?.animeInfo?.Overview ||
          `Stream ${animeInfo.title} ${epText} in HD Sub and Dub on ${website_name}.`,
        keywords: `watch ${animeInfo.title} ${epText}, ${animeInfo.title} sub, ${animeInfo.title} dub, ${website_name}`,
        image: animeInfo.poster,
        type: "video.episode",
        canonicalPath: `/watch/${animeId}`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: `${animeInfo.title} - ${epText}`,
          description:
            animeInfo?.animeInfo?.Overview ||
            `Watch ${animeInfo.title} ${epText} on ${website_name}.`,
          thumbnailUrl: animeInfo.poster,
          embedUrl: `${origin}/watch/${animeId}${episodeId ? `?ep=${episodeId}` : ""}`,
          uploadDate: new Date().toISOString().split("T")[0],
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animeId, animeInfo, activeEpisodeNum, episodeId]);

  useEffect(() => {
    setReminded(isReminderSet(animeId));
  }, [animeId]);

  useEffect(() => {
    if (!nextEpisodeSchedule?.nextEpisodeSchedule) {
      setCountdownText(null);
      return;
    }
    const targetMs =
      new Date(nextEpisodeSchedule.nextEpisodeSchedule).getTime() -
      new Date().getTimezoneOffset() * 60000;
    const tick = () => setCountdownText(formatCountdown(targetMs));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [nextEpisodeSchedule?.nextEpisodeSchedule]);

  // Power-user keyboard shortcuts (N, P, L, ?)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "?") {
        setShowShortcuts((prev) => !prev);
      } else if (e.key.toLowerCase() === "l") {
        setLightsOff((prev) => !prev);
      } else if (e.key.toLowerCase() === "n" && episodes?.length > 0) {
        const idx = episodes.findIndex(
          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
        );
        if (idx >= 0 && idx < episodes.length - 1) {
          const nextId = episodes[idx + 1].id.match(/ep=(\d+)/)?.[1];
          if (nextId) setEpisodeId(nextId);
        }
      } else if (e.key.toLowerCase() === "p" && episodes?.length > 0) {
        const idx = episodes.findIndex(
          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
        );
        if (idx > 0) {
          const prevId = episodes[idx - 1].id.match(/ep=(\d+)/)?.[1];
          if (prevId) setEpisodeId(prevId);
        }
      } else if (e.key === "Escape") {
        setShowShortcuts(false);
        setLightsOff(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [episodes, episodeId, setEpisodeId]);

  useEffect(() => {
    if (!animeId || !episodeId) return;
    const count = recordWatchView(animeId, episodeId);
    setViewCount(count);
    const updatedWatched = markEpisodeWatched(animeId, episodeId);
    setWatchedIds(new Set(updatedWatched.map(String)));
  }, [animeId, episodeId]);

  useEffect(() => {
    if (!animeId) return;
    setWatchedIds(new Set(getWatchedEpisodes(animeId).map(String)));
  }, [animeId]);

  // Start PeerJS host + poll/subscribe TV Cast session when casting is active
  useEffect(() => {
    if (!tvSession?.code) return;
    let active = true;

    const host = startTvCastHost(tvSession, {
      onConnected: (synced) => {
        if (active) setTvSession(synced);
      },
    });
    tvHostRef.current = host;

    const sync = async () => {
      const latest = await getTvCastSession(tvSession.code);
      if (!active || !latest) return;
      if (latest.action === "stop") {
        setTvSession(null);
      } else {
        setTvSession((prev) =>
          prev ? { ...latest, connected: prev.connected || latest.connected } : latest
        );
      }
    };
    const interval = setInterval(sync, 2500);
    const unsub = subscribeTvCastUpdates(tvSession.code, (updated) => {
      if (!active) return;
      if (updated.action === "stop") {
        setTvSession(null);
      } else {
        setTvSession(updated);
      }
    });
    return () => {
      active = false;
      clearInterval(interval);
      unsub();
      host.destroy();
      tvHostRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tvSession?.code]);

  // Push episode / server changes to TV automatically while casting
  useEffect(() => {
    if (!tvSession?.code || !episodeId) return;
    const patch = {
      episodeId,
      episodeNum: activeEpisodeNum || 1,
      serverType: activeServerType || "sub",
      serverName: activeServerName || "HD-1",
    };
    sendTvCastControl(tvSession.code, patch).then((updated) => {
      const next = updated || { ...tvSession, ...patch, updatedAt: Date.now() };
      tvHostRef.current?.pushUpdate(next);
      setTvSession((prev) => (prev ? { ...prev, ...next } : next));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, activeServerType, activeServerName]);

  useEffect(() => {
    if (totalEpisodes !== null && totalEpisodes === 0) {
      navigate(`/detail/${animeId}`);
    }
  }, [streamInfo, episodeId, animeId, totalEpisodes, navigate]);

  useEffect(() => {
    setTags([
      {
        condition: animeInfo?.animeInfo?.tvInfo?.rating,
        bgColor: "#ffffff",
        text: animeInfo?.animeInfo?.tvInfo?.rating,
      },
      {
        condition: animeInfo?.animeInfo?.tvInfo?.quality,
        bgColor: "#ffe0a6",
        text: animeInfo?.animeInfo?.tvInfo?.quality,
      },
      {
        condition: animeInfo?.animeInfo?.tvInfo?.sub,
        icon: faClosedCaptioning,
        bgColor: "#B0E3AF",
        text: animeInfo?.animeInfo?.tvInfo?.sub,
      },
      {
        condition: animeInfo?.animeInfo?.tvInfo?.dub,
        icon: faMicrophone,
        bgColor: "#B9E7FF",
        text: animeInfo?.animeInfo?.tvInfo?.dub,
      },
    ]);
  }, [animeId, animeInfo]);

  const handleFullscreen = async () => {
    const el = playerContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen failed:", err);
    }
  };

  function Tag({ bgColor, index, icon, text }) {
    return (
      <div
        className={`flex space-x-1 justify-center items-center px-[6px] py-[2px] text-black font-semibold text-[11px] ${
          index === 0 ? "rounded-l-[4px]" : "rounded-none"
        }`}
        style={{ backgroundColor: bgColor }}
      >
        {icon && <FontAwesomeIcon icon={icon} className="text-[11px]" />}
        <span>{text}</span>
      </div>
    );
  }

  const displayTitle =
    language === "EN" ? animeInfo?.title : animeInfo?.japanese_title;

  return (
    <div className="w-full min-h-screen bg-[#0e0e16] text-white relative overflow-x-hidden">
      {lightsOff && (
        <div
          onClick={() => setLightsOff(false)}
          className="fixed inset-0 bg-black/90 z-[1000005] cursor-pointer"
          title="Click anywhere to turn lights back on"
        />
      )}
      {/* Subtle Blurred Backdrop */}
      <div className="relative w-full overflow-hidden">
        <img
          src={
            !animeInfoLoading
              ? animeInfo?.poster || "/404.png"
              : "https://i.postimg.cc/rFZnx5tQ/2-Kn-Kzog-md.webp"
          }
          alt={`${animeInfo?.title || "Anime"} Poster`}
          className="absolute inset-0 w-full h-[560px] object-cover opacity-20 blur-2xl pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0e0e16]/75 via-[#0e0e16]/90 to-[#0e0e16] pointer-events-none" />

        <div
          className={`relative max-w-[1680px] mx-auto px-4 pt-[86px] pb-8 max-[768px]:pt-[72px] max-[500px]:px-2.5 ${
            lightsOff ? "" : "z-10"
          }`}
        >
          {/* Breadcrumb */}
          {animeInfo && (
            <nav className="flex items-center gap-x-2 text-[13px] text-gray-400 mb-4 flex-wrap">
              <Link to="/home" className="hover:text-[#ffe0a6] transition">
                Home
              </Link>
              <span>•</span>
              {animeInfo?.showType && (
                <>
                  <Link
                    to={`/${animeInfo.showType}`}
                    className="hover:text-[#ffe0a6] transition"
                  >
                    {animeInfo.showType}
                  </Link>
                  <span>•</span>
                </>
              )}
              <span className="text-gray-200 font-medium truncate max-w-[60vw]">
                Watching {displayTitle}
              </span>
            </nav>
          )}

          {/* Main 3-Column Anikoto-style Watch Grid */}
          <div
            className={`grid gap-4 items-start ${
              isExpanded
                ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px]"
                : "grid-cols-1 xl:grid-cols-[270px_minmax(0,1fr)_310px]"
            }`}
          >
            {/* Left Sidebar: Episode List (moves below player when expanded) */}
            <div
              className={`episodes flex flex-col bg-[#14141f] border border-white/10 rounded-xl overflow-hidden ${
                isExpanded
                  ? "order-2 xl:col-span-1 h-[380px]"
                  : "order-2 xl:order-1 h-[420px] xl:h-[580px]"
              }`}
            >
              {!episodes ? (
                <div className="h-[260px] xl:h-full flex items-center justify-center">
                  <BouncingLoader />
                </div>
              ) : (
                <Episodelist
                  episodes={episodes}
                  currentEpisode={episodeId}
                  onEpisodeClick={(id) => setEpisodeId(id)}
                  totalEpisodes={totalEpisodes}
                  watchedIds={watchedIds}
                />
              )}
            </div>

            {/* Center: Player + Controls + Servers + Schedule + Seasons + ShareBar */}
            <div
              className={`flex flex-col gap-3 min-w-0 ${
                isExpanded ? "order-1" : "order-1 xl:order-2"
              }`}
            >
              <div
                className={`player rounded-xl overflow-hidden border border-white/10 bg-black shadow-2xl ${
                  lightsOff ? "relative z-[1000010]" : ""
                }`}
              >
                <div
                  ref={playerContainerRef}
                  className={`w-full relative bg-black ${
                    tvSession
                      ? "min-h-[380px] sm:min-h-[450px] h-auto"
                      : isExpanded
                      ? "h-[600px] max-[1200px]:h-[55vw] max-[600px]:h-[65vw]"
                      : "h-[480px] max-[1400px]:h-[40vw] max-[1200px]:h-[48vw] max-[1024px]:h-[58vw] max-[600px]:h-[65vw]"
                  }`}
                >
                  {tvSession ? (
                    <TvCastRemote
                      session={tvSession}
                      animeInfo={animeInfo}
                      episodeNum={activeEpisodeNum}
                      canPrev={
                        episodes?.findIndex(
                          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
                        ) > 0
                      }
                      canNext={
                        episodes?.findIndex(
                          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
                        ) <
                        (episodes?.length || 0) - 1
                      }
                      onPrev={() => {
                        const idx = episodes?.findIndex(
                          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
                        );
                        if (idx > 0) {
                          const prevId =
                            episodes[idx - 1].id.match(/ep=(\d+)/)?.[1];
                          if (prevId) setEpisodeId(prevId);
                        }
                      }}
                      onNext={() => {
                        const idx = episodes?.findIndex(
                          (ep) => ep.id.match(/ep=(\d+)/)?.[1] === episodeId
                        );
                        if (idx >= 0 && idx < episodes.length - 1) {
                          const nextId =
                            episodes[idx + 1].id.match(/ep=(\d+)/)?.[1];
                          if (nextId) setEpisodeId(nextId);
                        }
                      }}
                      onTogglePlayPause={async () => {
                        const nextAction =
                          tvSession.action === "pause" ? "play" : "pause";
                        const updated = await sendTvCastControl(
                          tvSession.code,
                          { action: nextAction }
                        );
                        const next =
                          updated || {
                            ...tvSession,
                            action: nextAction,
                            updatedAt: Date.now(),
                          };
                        tvHostRef.current?.pushUpdate(next);
                        setTvSession((prev) =>
                          prev ? { ...prev, ...next } : next
                        );
                      }}
                      onSwitchServerType={(type) => {
                        setActiveServerType(type);
                      }}
                      onDisconnect={async () => {
                        const code = tvSession.code;
                        setTvSession(null);
                        await disconnectTvCastSession(code);
                      }}
                    />
                  ) : !buffering ? (
                    ["hd-1", "hd-2", "hd-3"].includes(
                      activeServerName.toLowerCase()
                    ) || activeServerType === "hindi" ? (
                      <IframePlayer
                        episodeId={episodeId}
                        servertype={activeServerType}
                        serverName={activeServerName}
                        animeInfo={animeInfo}
                        episodeNum={activeEpisodeNum}
                        episodes={episodes}
                        playNext={scheduleAutoNext}
                        autoPlay={autoPlay}
                        autoNext={autoNext}
                        customEmbedUrl={selectedHindiServer?.embedUrl || ""}
                        onFallbackServer={(failedName) => {
                          const hd1 =
                            servers?.find(
                              (s) =>
                                s.serverName?.toLowerCase() === "hd-1" &&
                                s.type === activeServerType
                            ) ||
                            servers?.find(
                              (s) => s.serverName?.toLowerCase() === "hd-1"
                            );
                          if (hd1) {
                            setActiveServerId(hd1.data_id);
                            setActiveServerName(hd1.serverName);
                            setActiveServerType(hd1.type);
                            localStorage.setItem("server_name", hd1.serverName);
                            localStorage.setItem("server_type", hd1.type);
                            setServerNotice(
                              `${failedName.toUpperCase()} was unavailable for this episode — switched to Animenova HD 1.`
                            );
                            setTimeout(() => setServerNotice(""), 5000);
                          }
                        }}
                      />
                    ) : (
                      <Player
                        streamUrl={streamUrl}
                        subtitles={subtitles}
                        intro={intro}
                        outro={outro}
                        serverName={activeServerName.toLowerCase()}
                        thumbnail={thumbnail}
                        autoSkipIntro={autoSkipIntro}
                        autoPlay={autoPlay}
                        autoNext={autoNext}
                        episodeId={episodeId}
                        episodes={episodes}
                        playNext={scheduleAutoNext}
                        animeInfo={animeInfo}
                        episodeNum={activeEpisodeNum}
                        streamInfo={streamInfo}
                      />
                    )
                  ) : (
                    <div className="absolute inset-0 flex justify-center items-center bg-black/70">
                      <BouncingLoader label="Loading Episode..." />
                    </div>
                  )}

                  {!buffering && !activeServerType && (
                    <p className="text-center underline font-medium text-[14px] text-gray-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none px-4">
                      {servers
                        ? "Probably this server is down, try other servers or reload."
                        : "Probably streaming server is down. Either reload or try again later."}
                    </p>
                  )}

                  {pendingNextEp && (
                    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b0c14]/90 backdrop-blur-sm px-4 text-center">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#ffbade]">
                        Up Next
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
                        Episode {pendingNextEp.number} starting in{" "}
                        <span className="text-[#ffdd95] tabular-nums">
                          {nextCountdown}s
                        </span>
                      </h3>
                      <div className="flex items-center gap-3 mt-4">
                        <button
                          type="button"
                          onClick={() => {
                            const nextId = pendingNextEp.id;
                            setPendingNextEp(null);
                            setEpisodeId(nextId);
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#ffdd95] to-[#ffbade] text-[#0b0c14] text-xs font-bold"
                        >
                          Play Now
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingNextEp(null)}
                          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {!buffering && (
                  <Watchcontrols
                    autoPlay={autoPlay}
                    setAutoPlay={setAutoPlay}
                    autoSkipIntro={autoSkipIntro}
                    setAutoSkipIntro={setAutoSkipIntro}
                    autoNext={autoNext}
                    setAutoNext={setAutoNext}
                    episodes={episodes}
                    totalEpisodes={totalEpisodes}
                    episodeId={episodeId}
                    onButtonClick={(id) => setEpisodeId(id)}
                    isExpanded={isExpanded}
                    setIsExpanded={setIsExpanded}
                    lightsOff={lightsOff}
                    setLightsOff={setLightsOff}
                    isCasting={Boolean(tvSession)}
                    onToggleShortcuts={() => setShowShortcuts((prev) => !prev)}
                    onCastToTv={async () => {
                      if (tvSession) {
                        await disconnectTvCastSession(tvSession.code);
                        setTvSession(null);
                        return;
                      }
                      if (!animeInfo || !episodeId) return;
                      const session = await createTvCastSession({
                        animeId: animeInfo.data_id || animeId,
                        slugId: animeInfo.id || animeId,
                        title: animeInfo.title,
                        japanese_title: animeInfo.japanese_title,
                        poster: animeInfo.poster,
                        episodeId,
                        episodeNum: activeEpisodeNum || 1,
                        serverType: activeServerType || "sub",
                        serverName: activeServerName || "HD-1",
                      });
                      if (session) setTvSession(session);
                    }}
                    onWatchTogether={async () => {
                      if (!user) {
                        openAuthModal("login");
                        return;
                      }
                      if (!animeInfo || !episodeId) return;
                      const room = await createW2GRoom({
                        animeId: animeInfo.data_id,
                        slugId: animeInfo.id,
                        title: animeInfo.title,
                        japanese_title: animeInfo.japanese_title,
                        poster: animeInfo.poster,
                        score: animeInfo.animeInfo?.["MAL Score"] || "",
                        showType: animeInfo.showType || "TV",
                        duration: animeInfo.animeInfo?.Duration || "24 min",
                        totalEpisodes,
                        episodeId,
                        episodeNum: activeEpisodeNum || 1,
                        serverType: activeServerType || "sub",
                        hostName: user.username,
                      });
                      if (room?.roomId) {
                        navigate(`/watch2gether/${room.roomId}`);
                      }
                    }}
                  />
                )}
              </div>

              {serverNotice && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-2 text-xs font-medium text-amber-200 flex items-center justify-between gap-2">
                  <span>{serverNotice}</span>
                  <button
                    type="button"
                    onClick={() => setServerNotice("")}
                    className="text-amber-300/70 hover:text-white font-bold"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Server Selector */}
              <Servers
                servers={mergedServers}
                activeEpisodeNum={activeEpisodeNum}
                activeServerId={activeServerId}
                setActiveServerId={setActiveServerId}
                serverLoading={serverLoading}
                setActiveServerType={setActiveServerType}
                activeServerType={activeServerType}
                setActiveServerName={setActiveServerName}
              />

              <Banner728x90Ad />

              {/* Next Episode Schedule Banner */}
              {nextEpisodeSchedule?.nextEpisodeSchedule &&
                showNextEpisodeSchedule && (
                  <div className="w-full px-4 py-3 rounded-xl bg-[#14141f] border border-[#ffe0a6]/25 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-[13px] text-gray-200 flex-wrap">
                      <FontAwesomeIcon
                        icon={faClock}
                        className="text-[#ffe0a6]"
                      />
                      <span>Next episode in</span>
                      {countdownText && (
                        <span className="px-2 py-0.5 rounded bg-[#ffe0a6]/15 border border-[#ffe0a6]/40 text-[#ffe0a6] font-mono font-bold text-xs">
                          {countdownText}
                        </span>
                      )}
                      <span className="text-xs text-gray-400">
                        (
                        {new Date(
                          new Date(
                            nextEpisodeSchedule.nextEpisodeSchedule
                          ).getTime() -
                            new Date().getTimezoneOffset() * 60000
                        ).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })}
                        )
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const { added } = toggleEpisodeReminder({
                            id: animeId,
                            title: animeInfo?.title || "Anime",
                            episode_no: (Number(activeEpisodeNum) || 0) + 1,
                          });
                          setReminded(added);
                        }}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border transition ${
                          reminded
                            ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                            : "bg-white/5 border-white/10 text-gray-200 hover:border-[#ffe0a6]/40 hover:text-[#ffe0a6]"
                        }`}
                      >
                        <FontAwesomeIcon
                          icon={reminded ? faCheck : faBell}
                          className="text-[10px]"
                        />
                        <span>{reminded ? "Reminded" : "Remind Me"}</span>
                      </button>
                      <button
                        type="button"
                        className="text-lg font-bold text-gray-400 hover:text-white leading-none px-1"
                        onClick={() => setShowNextEpisodeSchedule(false)}
                        aria-label="Dismiss schedule"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}

              {showShortcuts && (
                <div className="w-full px-4 py-3 rounded-xl bg-[#14141f] border border-[#ffe0a6]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-gray-300">
                    <span className="font-bold text-[#ffe0a6]">Shortcuts:</span>
                    <span><kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono">N</kbd> Next Ep</span>
                    <span><kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono">P</kbd> Prev Ep</span>
                    <span><kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono">L</kbd> Lights</span>
                    <span><kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono">?</kbd> Toggle</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowShortcuts(false)}
                    className="text-gray-400 hover:text-white font-bold"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Watch Order & Seasons */}
              {seasons?.length > 0 && (
                <div className="flex flex-col gap-y-3 bg-[#14141f] border border-white/10 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-bold text-white">
                      Watch Order &amp; Seasons
                    </h2>
                    <span className="text-[11px] text-gray-400">
                      {seasons.length} Parts
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {(() => {
                      const currentIdx = seasons.findIndex(
                        (s) => animeId === String(s.id)
                      );
                      return seasons.map((season, index) => {
                        const isCurrent = animeId === String(season.id);
                        const isUpNext =
                          currentIdx >= 0 && index === currentIdx + 1;
                        return (
                          <Link
                            to={`/detail/${season.id}`}
                            key={index}
                            className={`relative h-[66px] rounded-lg overflow-hidden cursor-pointer group border transition ${
                              isCurrent
                                ? "border-[#ffe0a6] ring-1 ring-[#ffe0a6]/40"
                                : isUpNext
                                ? "border-emerald-400/50 hover:border-emerald-300"
                                : "border-white/10 hover:border-[#ffe0a6]/60"
                            }`}
                          >
                            <span className="absolute top-1 left-1.5 z-30 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-gray-200">
                              #{index + 1}
                            </span>
                            {(isCurrent || isUpNext) && (
                              <span
                                className={`absolute top-1 right-1.5 z-30 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  isCurrent
                                    ? "bg-[#ffe0a6] text-black"
                                    : "bg-emerald-500/85 text-white"
                                }`}
                              >
                                {isCurrent ? "Watching" : "Up Next"}
                              </span>
                            )}
                            <p
                              className={`text-[12px] text-center font-bold absolute bottom-1.5 left-1/2 -translate-x-1/2 w-full px-2 z-30 line-clamp-2 group-hover:text-[#ffe0a6] ${
                                isCurrent ? "text-[#ffe0a6]" : "text-white"
                              }`}
                            >
                              {season.season}
                            </p>
                            <div className="absolute inset-0 z-10 bg-black/60" />
                            <img
                              src={season.season_poster || "/404.png"}
                              alt=""
                              className="w-full h-full object-cover blur-[2px] opacity-60 group-hover:scale-105 transition"
                            />
                          </Link>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* Episode Reactions & Share Bar */}
              <EpisodeReactions
                animeId={animeId}
                episodeNumber={activeEpisodeNum}
              />
              <ShareBar
                title={animeInfo?.title}
                episodeNumber={activeEpisodeNum}
                useCurrentUrl
                className="!mt-0 !mx-0"
              />
              <NativeBannerAd className="!my-1" />
            </div>

            {/* Right Sidebar: Anime Info Card + Related Anime */}
            <aside className="order-3 flex flex-col gap-4">
              <div className="bg-[#14141f] border border-white/10 rounded-xl p-4 flex flex-col gap-3.5">
                <div className="flex gap-3.5 items-start">
                  {animeInfo && animeInfo?.poster ? (
                    <img
                      src={animeInfo?.poster || "/404.png"}
                      alt={animeInfo?.title || ""}
                      className="w-[88px] h-[126px] rounded-lg object-cover shrink-0 border border-white/10 shadow-md"
                    />
                  ) : (
                    <Skeleton className="w-[88px] h-[126px] rounded-lg shrink-0" />
                  )}

                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    {animeInfo && animeInfo?.title ? (
                      <h1 className="text-[17px] font-bold leading-snug text-white">
                        {displayTitle}
                      </h1>
                    ) : (
                      <Skeleton className="w-full h-[20px] rounded-lg" />
                    )}

                    <div className="flex flex-wrap gap-1 items-center">
                      {animeInfo ? (
                        tags.map(
                          ({ condition, icon, bgColor, text }, index) =>
                            condition && (
                              <Tag
                                key={index}
                                index={index}
                                bgColor={bgColor}
                                icon={icon}
                                text={text}
                              />
                            )
                        )
                      ) : (
                        <Skeleton className="w-[70px] h-[18px] rounded-lg" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-gray-400">
                      {animeInfo?.animeInfo?.tvInfo?.showType && (
                        <span>{animeInfo.animeInfo.tvInfo.showType}</span>
                      )}
                      {animeInfo?.animeInfo?.tvInfo?.showType &&
                        animeInfo?.animeInfo?.tvInfo?.duration && <span>•</span>}
                      {animeInfo?.animeInfo?.tvInfo?.duration && (
                        <span>{animeInfo.animeInfo.tvInfo.duration}</span>
                      )}
                      {viewCount > 0 && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-gray-300">
                            <FontAwesomeIcon
                              icon={faEye}
                              className="text-[#ffe0a6] text-[11px]"
                            />
                            <span>{formatViewCount(viewCount)}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Metadata Grid */}
                {animeInfo?.animeInfo && (
                  <div className="grid grid-cols-2 gap-2 bg-[#0e0e16]/80 border border-white/5 rounded-lg p-2.5 text-[11.5px]">
                    {animeInfo.animeInfo["MAL Score"] && (
                      <div className="flex flex-col">
                        <span className="text-gray-500">Score</span>
                        <span className="text-[#ffe0a6] font-semibold">
                          ★ {animeInfo.animeInfo["MAL Score"]}
                        </span>
                      </div>
                    )}
                    {animeInfo.animeInfo.Status && (
                      <div className="flex flex-col">
                        <span className="text-gray-500">Status</span>
                        <span className="text-gray-200 font-medium truncate">
                          {animeInfo.animeInfo.Status}
                        </span>
                      </div>
                    )}
                    {animeInfo.animeInfo.Aired && (
                      <div className="flex flex-col col-span-2">
                        <span className="text-gray-500">Aired</span>
                        <span className="text-gray-200 font-medium truncate">
                          {animeInfo.animeInfo.Aired}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {animeInfo?.animeInfo?.Genres?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {animeInfo.animeInfo.Genres.slice(0, 5).map((genre) => (
                      <Link
                        key={genre}
                        to={`/genre/${genre.toLowerCase().replace(/\s+/g, "-")}`}
                        className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-[#ffe0a6]/20 hover:text-[#ffe0a6] border border-white/10 text-[11px] text-gray-300 transition"
                      >
                        {genre}
                      </Link>
                    ))}
                  </div>
                )}

                {animeInfo ? (
                  animeInfo?.animeInfo?.Overview && (
                    <div className="text-[12.5px] text-gray-300 leading-relaxed max-h-[120px] overflow-y-auto pr-1">
                      {animeInfo.animeInfo.Overview.length > 220 ? (
                        <>
                          {isFullOverview
                            ? animeInfo.animeInfo.Overview
                            : `${animeInfo.animeInfo.Overview.slice(0, 220)}... `}
                          <button
                            type="button"
                            className="text-[#ffe0a6] font-semibold hover:underline ml-1"
                            onClick={() => setIsFullOverview(!isFullOverview)}
                          >
                            {isFullOverview ? "- Less" : "+ More"}
                          </button>
                        </>
                      ) : (
                        animeInfo.animeInfo.Overview
                      )}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col gap-2">
                    <Skeleton className="w-full h-[10px] rounded" />
                    <Skeleton className="w-4/5 h-[10px] rounded" />
                    <Skeleton className="w-3/5 h-[10px] rounded" />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    to={`/detail/${animeId}`}
                    className="text-[12px] font-semibold bg-[#ffe0a6] hover:bg-[#ffd27d] text-black rounded-lg px-3.5 py-1.5 transition"
                  >
                    View Detail
                  </Link>
                  {animeInfo && <WatchlistButton anime={animeInfo} />}
                </div>

                <div className="pt-2 border-t border-white/10">
                  <QuickRating animeId={animeInfo?.data_id || animeId} />
                </div>
              </div>

              {/* Related Anime in Right Sidebar */}
              {animeInfo && animeInfo.related_data ? (
                <Sidecard
                  label="Related Anime"
                  data={animeInfo.related_data}
                  className="!mt-0"
                />
              ) : (
                <SidecardLoader className="!mt-0" />
              )}
            </aside>
          </div>

          {/* Bottom Content: Characters / Voice Actors + Recommended + Most Popular */}
          <div className="mt-8 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-6">
            <div className="flex flex-col gap-y-7 min-w-0">
              {animeInfo?.charactersVoiceActors?.length > 0 && (
                <Voiceactor animeInfo={animeInfo} className="!mt-0" />
              )}
              {animeInfo?.recommended_data?.length > 0 ? (
                <CategoryCard
                  label="Recommended for you"
                  data={animeInfo.recommended_data}
                  limit={animeInfo.recommended_data.length}
                  showViewMore={false}
                />
              ) : (
                <CategoryCardLoader className="mt-2" />
              )}
            </div>
            <div>
              {homeInfo && homeInfo.most_popular && (
                <Sidecard
                  label="Most Popular"
                  data={homeInfo.most_popular.slice(0, 10)}
                  className="!mt-0"
                  limit={10}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
