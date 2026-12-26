import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faInfoCircle,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";
import {
  faFacebookMessenger,
  faRedditAlien,
  faTelegramPlane,
  faWhatsapp,
  faXTwitter,
} from "@fortawesome/free-brands-svg-icons";
import website_name from "@/src/config/website";

export default function ShareBar({
  className = "",
  title = "",
  episodeNumber = "",
  useCurrentUrl = false,
}) {
  const [copied, setCopied] = useState(false);
  const rawUrl = useCurrentUrl ? window.location.href : window.location.origin;
  const rawText = title
    ? episodeNumber
      ? `Watch ${title} Episode ${episodeNumber} in HD on ${website_name}!`
      : `Watch ${title} in HD Sub & Dub on ${website_name}!`
    : `Watch anime online free in HD Sub & Dub on ${website_name}!`;
  const shareUrl = encodeURIComponent(rawUrl);
  const shareText = encodeURIComponent(rawText);

  const handleCopy = async () => {
    if (navigator.share && useCurrentUrl) {
      try {
        await navigator.share({ title: title || website_name, text: rawText, url: rawUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(rawUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className={`mt-4 bg-[#141622] border border-white/10 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 max-[1200px]:mx-4 ${className}`}>
      <p className="text-xs text-gray-300 flex items-center gap-2">
        <FontAwesomeIcon
          icon={faInfoCircle}
          className="text-[#ffe0a6] shrink-0"
        />
        <span>
          If you enjoy the website, please consider sharing it with your
          friends. Thank you!
        </span>
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={copied ? faCheck : faShareNodes} />
          <span>{copied ? "Copied!" : "Share"}</span>
        </button>

        <a
          href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}
          target="_blank"
          rel="noreferrer"
          className="bg-black hover:bg-neutral-800 border border-white/15 text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={faXTwitter} />
          <span>Post</span>
        </a>

        <a
          href={`https://api.whatsapp.com/send?text=${shareText}%20${shareUrl}`}
          target="_blank"
          rel="noreferrer"
          className="bg-[#25D366] hover:bg-[#20bd5a] text-black text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={faWhatsapp} />
          <span>Share</span>
        </a>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
          target="_blank"
          rel="noreferrer"
          className="bg-[#0084FF] hover:bg-[#0073e6] text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={faFacebookMessenger} />
          <span>Share</span>
        </a>

        <a
          href={`https://www.reddit.com/submit?url=${shareUrl}&title=${shareText}`}
          target="_blank"
          rel="noreferrer"
          className="bg-[#FF4500] hover:bg-[#e03d00] text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={faRedditAlien} />
          <span>Share</span>
        </a>

        <a
          href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Share on Telegram"
          className="bg-[#229ED9] hover:bg-[#1c8cc2] text-white text-xs w-7 h-7 rounded-md flex items-center justify-center transition"
        >
          <FontAwesomeIcon icon={faTelegramPlane} />
        </a>
      </div>
    </div>
  );
}
