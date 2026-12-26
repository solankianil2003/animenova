import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faShareFromSquare, faXmark } from "@fortawesome/free-solid-svg-icons";

const DISMISS_KEY = "animenova_pwa_banner_dismissed_at";

export async function triggerPwaInstall() {
  const promptEvent = window.__deferredPwaPrompt;
  if (!promptEvent) return false;
  try {
    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") {
      window.__deferredPwaPrompt = null;
      window.dispatchEvent(new Event("animenova:pwa-installed"));
      return true;
    }
  } catch {
    // ignore prompt errors
  }
  return false;
}

export default function MobileInstallBanner() {
  const [canInstall, setCanInstall] = useState(() =>
    Boolean(window.__deferredPwaPrompt)
  );
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return Date.now() - ts < 7 * 24 * 60 * 60 * 1000;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator?.standalone === true;
    if (standalone) {
      setDismissed(true);
      return;
    }

    const ua = navigator.userAgent || "";
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    setIsIos(iosDevice);

    const onInstallable = () => setCanInstall(true);
    const onInstalled = () => setDismissed(true);

    window.addEventListener("animenova:pwa-installable", onInstallable);
    window.addEventListener("animenova:pwa-installed", onInstalled);
    return () => {
      window.removeEventListener("animenova:pwa-installable", onInstallable);
      window.removeEventListener("animenova:pwa-installed", onInstalled);
    };
  }, []);

  if (dismissed || (!canInstall && !isIos)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  return (
    <div className="md:hidden fixed bottom-16 left-3 right-3 z-[99998] rounded-2xl bg-[#141624]/95 backdrop-blur-md border border-[#ffdd95]/30 shadow-[0_10px_30px_rgba(0,0,0,0.6)] p-3 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/tv-icon-192.png"
          alt="Animenova"
          className="w-9 h-9 rounded-xl shrink-0 border border-white/10"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-white truncate">
            Install Animenova App
          </p>
          <p className="text-[11px] text-white/65 truncate">
            {canInstall
              ? "1-tap shortcut for faster HD streaming"
              : "Tap Share -> Add to Home Screen"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {canInstall ? (
          <button
            type="button"
            onClick={triggerPwaInstall}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ffdd95] to-[#ffbade] text-[#0b0c14] text-xs font-bold flex items-center gap-1.5"
          >
            <FontAwesomeIcon icon={faDownload} className="text-[11px]" />
            <span>Install</span>
          </button>
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-[#ffdd95] font-semibold flex items-center gap-1">
            <FontAwesomeIcon icon={faShareFromSquare} />
            <span>Share</span>
          </span>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
        >
          <FontAwesomeIcon icon={faXmark} className="text-xs" />
        </button>
      </div>
    </div>
  );
}
