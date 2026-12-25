import { useEffect, useRef } from "react";
import { ADSTERRA_CONFIG } from "@/src/config/ads";

/**
 * Dynamically injects an Adsterra Native Banner into React without placing
 * raw <script> tags in index.html (avoids cPanel ModSecurity blocks & works across SPA routes).
 */
export function NativeBannerAd({ className = "" }) {
  const hostRef = useRef(null);
  const { enabled, containerId, scriptSrc } = ADSTERRA_CONFIG.nativeBanner;

  useEffect(() => {
    if (!enabled || !hostRef.current) return;
    const container = hostRef.current;
    container.innerHTML = "";

    const adDiv = document.createElement("div");
    adDiv.id = containerId;
    container.appendChild(adDiv);

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = scriptSrc;
    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [enabled, containerId, scriptSrc]);

  if (!enabled) return null;

  return (
    <div
      className={`w-full my-4 rounded-xl bg-[#14141f]/70 border border-white/5 p-3 overflow-hidden ${className}`}
    >
      <div ref={hostRef} className="w-full min-h-[60px]" />
    </div>
  );
}

/**
 * Isolated 728x90 Banner inside an iframe srcDoc so global `atOptions`
 * re-initializes cleanly across React SPA navigations.
 */
export function Banner728x90Ad({ className = "" }) {
  const { enabled, key, scriptSrc, width, height } =
    ADSTERRA_CONFIG.banner728x90;

  if (!enabled) return null;

  const html = `<!DOCTYPE html><html><head><style>body{margin:0;padding:0;display:flex;justify-content:center;align-items:center;background:transparent;overflow:hidden;}</style></head><body><script>atOptions={'key':'${key}','format':'iframe','height':${height},'width':${width},'params':{}};</script><script data-cfasync="false" src="${scriptSrc}"></script></body></html>`;

  return (
    <div
      className={`hidden md:flex w-full justify-center my-2 ${className}`}
    >
      <iframe
        title="Sponsored Banner"
        srcDoc={html}
        width={width}
        height={height}
        scrolling="no"
        className="border-0 overflow-hidden rounded-lg bg-[#14141f]/50"
      />
    </div>
  );
}

/**
 * Loads Social Bar and Popunder scripts dynamically outside Splash & /tv fullscreen.
 */
export function GlobalAdScripts({ disabled = false }) {
  useEffect(() => {
    if (disabled) return;

    const injected = [];
    const injectScript = (src, id) => {
      if (document.getElementById(id)) return;
      const script = document.createElement("script");
      script.id = id;
      script.async = true;
      script.setAttribute("data-cfasync", "false");
      script.src = src;
      document.body.appendChild(script);
      injected.push(script);
    };

    if (ADSTERRA_CONFIG.socialBar.enabled) {
      injectScript(ADSTERRA_CONFIG.socialBar.scriptSrc, "adsterra-social-bar");
    }
    if (ADSTERRA_CONFIG.popunder.enabled) {
      injectScript(ADSTERRA_CONFIG.popunder.scriptSrc, "adsterra-popunder");
    }

    return () => {
      injected.forEach((el) => el.remove());
    };
  }, [disabled]);

  return null;
}
