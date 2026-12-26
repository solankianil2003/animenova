import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClockRotateLeft,
  faFire,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";

const RECENT_KEY = "animenova_recent_searches_v1";

const TRENDING_SEARCHES = [
  "Solo Leveling",
  "One Piece",
  "Jujutsu Kaisen",
  "Black Clover",
  "Demon Slayer",
  "Naruto Shippuden",
];

export function saveRecentSearch(keyword) {
  const clean = String(keyword || "").trim();
  if (!clean) return;
  try {
    const existing = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    const next = [
      clean,
      ...list.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export default function QuickSearchPanel({ onSelectKeyword }) {
  const [recent, setRecent] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-[#141622] p-3.5 flex flex-col gap-3.5 text-white shadow-2xl">
      {recent.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <FontAwesomeIcon icon={faClockRotateLeft} className="text-[10px]" />
              <span>Recent Searches</span>
            </span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                clearRecent();
              }}
              className="text-[11px] text-gray-400 hover:text-rose-400 flex items-center gap-1 transition"
            >
              <FontAwesomeIcon icon={faTrash} className="text-[10px]" />
              <span>Clear</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((term) => (
              <button
                key={term}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectKeyword(term);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-gray-200 transition"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#ffdd95] flex items-center gap-1.5 mb-2">
          <FontAwesomeIcon icon={faFire} className="text-[11px]" />
          <span>Trending Now</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TRENDING_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectKeyword(term);
              }}
              className="px-2.5 py-1 rounded-full bg-[#ffdd95]/10 hover:bg-[#ffdd95] border border-[#ffdd95]/30 text-xs font-medium text-[#ffdd95] hover:text-[#0b0c14] transition"
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
