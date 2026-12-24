import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookmark,
  faCheck,
  faChevronDown,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { WATCHLIST_STATUSES } from "@/src/utils/watchlist.utils";
import { useAuth } from "@/src/context/AuthContext";

export default function WatchlistButton({ anime, className = "" }) {
  const { user, watchlist, updateWatchlist, openAuthModal } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const boxRef = useRef(null);

  const status =
    user && anime?.id
      ? watchlist.find((item) => String(item.id) === String(anime.id))
          ?.listStatus || null
      : null;

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (!anime?.id) return null;

  const activeLabel =
    WATCHLIST_STATUSES.find((s) => s.key === status)?.label || "Add to List";

  const handleToggle = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = async (nextStatus) => {
    setSaving(true);
    try {
      await updateWatchlist(anime, nextStatus);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={boxRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        disabled={saving}
        onClick={handleToggle}
        className={`flex items-center gap-x-2 px-5 py-2.5 rounded-3xl font-semibold text-sm transition ${
          status
            ? "bg-[#ffe0a6] text-black"
            : "bg-white/15 hover:bg-white/25 text-white"
        }`}
      >
        <FontAwesomeIcon icon={status ? faCheck : faBookmark} />
        <span>{activeLabel}</span>
        <FontAwesomeIcon icon={faChevronDown} className="text-[11px]" />
      </button>

      {open && user && (
        <div className="absolute left-0 mt-2 w-48 bg-[#2B2A3C] border border-white/10 rounded-xl shadow-2xl z-[1000] overflow-hidden">
          {WATCHLIST_STATUSES.map((opt) => (
            <button
              type="button"
              key={opt.key}
              onClick={() => handleSelect(opt.key)}
              className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-[#373646] transition ${
                status === opt.key ? "text-[#ffe0a6] font-bold" : "text-white"
              }`}
            >
              <span>{opt.label}</span>
              {status === opt.key && (
                <FontAwesomeIcon icon={faCheck} className="text-xs" />
              )}
            </button>
          ))}
          {status && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-[#373646] border-t border-white/10 flex items-center gap-2"
            >
              <FontAwesomeIcon icon={faTrash} className="text-xs" />
              <span>Remove from List</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
