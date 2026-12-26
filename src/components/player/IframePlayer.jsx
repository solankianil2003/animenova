/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBug, faExclamationTriangle, faRotateRight } from "@fortawesome/free-solid-svg-icons";
import BouncingLoader from "../ui/bouncingloader/Bouncingloader";
import { openFeedbackModal } from "../feedback/FeedbackWidget";

export default function IframePlayer({
  episodeId,
  serverName,
  servertype,
  animeInfo,
  episodeNum,
  episodes,
  playNext,
  autoPlay = true,
  autoNext = true,
  onFallbackServer,
  customEmbedUrl = "",
}) {
  const baseURL =
    import.meta.env.VITE_BASE_IFRAME_URL || "https://megaplay.buzz/stream/s-2";

  const buildIframeTarget = () => {
    if (customEmbedUrl) return customEmbedUrl;
    const key = serverName.toLowerCase();
    const params = new URLSearchParams();
    if (autoPlay) params.set("autostart", "true");

    if (key === "hd-1") {
      const qs = params.toString();
      return `${baseURL}/${episodeId}/${servertype}${qs ? `?${qs}` : ""}`;
    }
    if (key === "hd-2") {
      const qs = params.toString();
      return `https://megaplay.buzz/videojs/stream/s-2/${episodeId}/${servertype}${qs ? `?${qs}` : ""}`;
    }
    if (key === "hd-3") {
      params.set("s", "bcdn");
      return `${baseURL}/${episodeId}/${servertype}?${params.toString()}`;
    }
    // Commented out vidwish.live (HD-4) due to frequent 404s
    // if (key === "hd-4") return `${import.meta.env.VITE_BASE_IFRAME_URL_2}/${episodeId}/${servertype}`;
    return "";
  };

  const [loading, setLoading] = useState(true);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeSrc, setIframeSrc] = useState("");
  const [streamError, setStreamError] = useState(null);
  const hasTriggeredNextRef = useRef(false);
  const [currentEpisodeIndex, setCurrentEpisodeIndex] = useState(
    episodes?.findIndex(
      (episode) => episode.id.match(/ep=(\d+)/)?.[1] === episodeId
    )
  );

  useEffect(() => {
    let active = true;
    const target = buildIframeTarget();

    const loadIframeUrl = async () => {
      setLoading(true);
      setIframeLoaded(false);
      setStreamError(null);
      setIframeSrc("");

      if (!target) {
        setStreamError("Server URL is not configured.");
        setLoading(false);
        return;
      }

      if (!customEmbedUrl) {
        try {
          const res = await fetch(
            `/api/check-stream?url=${encodeURIComponent(target)}`
          );
          const data = await res.json().catch(() => null);
          if (!active) return;

          if (data?.ok && data.available === false) {
            if (serverName.toLowerCase() !== "hd-1" && onFallbackServer) {
              onFallbackServer(serverName);
              return;
            }
            setStreamError(
              data.reason || "This stream is currently unavailable on this server."
            );
            setLoading(false);
            return;
          }
        } catch {
          // Fallback to normal iframe load if pre-check fails
        }
      }

      if (active) {
        setIframeSrc(target);
      }
    };

    loadIframeUrl();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, servertype, serverName, animeInfo, customEmbedUrl]);

  useEffect(() => {
    hasTriggeredNextRef.current = false;
    if (episodes?.length > 0) {
      const newIndex = episodes.findIndex(
        (episode) => episode.id.match(/ep=(\d+)/)?.[1] === episodeId
      );
      setCurrentEpisodeIndex(newIndex);
    }
  }, [episodeId, episodes]);

  useEffect(() => {
    const handleMessage = (event) => {
      const data = event?.data;
      if (!data || typeof data !== "object") return;
      const { currentTime, duration } = data;
      if (typeof currentTime === "number" && typeof duration === "number" && duration > 30) {
        if (
          !hasTriggeredNextRef.current &&
          currentTime >= duration - 1 &&
          currentEpisodeIndex < episodes?.length - 1 &&
          autoNext
        ) {
          hasTriggeredNextRef.current = true;
          playNext(episodes[currentEpisodeIndex + 1].id.match(/ep=(\d+)/)?.[1]);
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [autoNext, currentEpisodeIndex, episodes, playNext]);

  useEffect(() => {
    setLoading(true);
    setIframeLoaded(false);
    const safetyTimer = setTimeout(() => {
      setIframeLoaded(true);
      setLoading(false);
    }, 4500);
    return () => {
      clearTimeout(safetyTimer);
      try {
        const continueWatching = JSON.parse(localStorage.getItem("continueWatching")) || [];
        const newEntry = {
          id: animeInfo?.id,
          data_id: animeInfo?.data_id,
          episodeId,
          episodeNum,
          adultContent: animeInfo?.adultContent,
          poster: animeInfo?.poster,
          title: animeInfo?.title,
          japanese_title: animeInfo?.japanese_title,
          updatedAt: Date.now(),
        };
        if (!newEntry.data_id) return;

        const filtered = continueWatching.filter(
          (item) => item.data_id !== newEntry.data_id
        );

        filtered.unshift(newEntry);

        localStorage.setItem("continueWatching", JSON.stringify(filtered));
      } catch (err) {
        console.error("Failed to save continueWatching:", err);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, servertype]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Animenova Player Loader Overlay */}
      <div
        className={`absolute inset-0 flex justify-center items-center bg-[#0b0c14]/95 backdrop-blur-sm z-10 transition-opacity duration-500 ${
          loading && !streamError
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <BouncingLoader label="Summoning HD Stream..." />
      </div>

      {streamError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0d0e18] px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300 text-xl mb-3">
            <FontAwesomeIcon icon={faExclamationTriangle} />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-white">
            Server Temporarily Unavailable
          </h3>
          <p className="text-xs sm:text-sm text-white/65 max-w-md mt-1.5">
            {streamError}. Try switching to another server or Sub/Dub below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
            {serverName.toLowerCase() !== "hd-1" && onFallbackServer && (
              <button
                type="button"
                onClick={() => onFallbackServer(serverName)}
                className="px-4 py-2 rounded-xl bg-[#ffdd95] hover:bg-[#ffe7b3] text-[#0b0c14] text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <FontAwesomeIcon icon={faRotateRight} />
                <span>Switch to Animenova HD 1</span>
              </button>
            )}
            <button
              type="button"
              onClick={openFeedbackModal}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <FontAwesomeIcon icon={faBug} />
              <span>Report Issue</span>
            </button>
          </div>
        </div>
      ) : (
        <iframe
          key={`${episodeId}-${servertype}-${serverName}-${iframeSrc}`}
          src={iframeSrc}
          title={
            animeInfo?.title
              ? `${animeInfo.title} Episode ${episodeNum || 1} Player`
              : "Animenova Video Player"
          }
          allow="fullscreen *; autoplay *; encrypted-media *; picture-in-picture *"
          allowFullScreen
          webkitallowfullscreen="true"
          mozallowfullscreen="true"
          className={`w-full h-full border-0 transition-opacity duration-500 ${
            iframeLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => {
            setIframeLoaded(true);
            setTimeout(() => setLoading(false), 1800);
          }}
        ></iframe>
      )}
    </div>
  );
}
