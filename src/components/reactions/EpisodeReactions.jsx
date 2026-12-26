import { useEffect, useState } from "react";

const REACTIONS = [
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "emotional", emoji: "😭", label: "Emotional" },
  { id: "mindblown", emoji: "🤯", label: "Mind-Blown" },
  { id: "funny", emoji: "😂", label: "Funny" },
  { id: "mustwatch", emoji: "⭐", label: "Must Watch" },
];

const LOCAL_RX_KEY = "animenova_ep_reactions_v1";

function getSavedReaction(rxKey) {
  try {
    const map = JSON.parse(localStorage.getItem(LOCAL_RX_KEY) || "{}") || {};
    return map[rxKey] || "";
  } catch {
    return "";
  }
}

function saveReaction(rxKey, reactionId) {
  try {
    const map = JSON.parse(localStorage.getItem(LOCAL_RX_KEY) || "{}") || {};
    if (reactionId) {
      map[rxKey] = reactionId;
    } else {
      delete map[rxKey];
    }
    localStorage.setItem(LOCAL_RX_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export default function EpisodeReactions({ animeId, episodeNumber }) {
  const rxKey = `${animeId || "anime"}:${episodeNumber || "1"}`
    .replace(/[^a-zA-Z0-9:_-]/g, "")
    .slice(0, 120);

  const [counts, setCounts] = useState({
    fire: 0,
    emotional: 0,
    mindblown: 0,
    funny: 0,
    mustwatch: 0,
  });
  const [selected, setSelected] = useState(() => getSavedReaction(rxKey));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSelected(getSavedReaction(rxKey));
    let active = true;
    fetch(`/api/reactions?key=${encodeURIComponent(rxKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.ok && data.counts) {
          setCounts(data.counts);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rxKey]);

  const handleReact = async (reactionId) => {
    if (busy) return;
    const prev = selected;
    const next = prev === reactionId ? "" : reactionId;

    // Optimistic update
    setSelected(next);
    saveReaction(rxKey, next);
    setCounts((c) => {
      const updated = { ...c };
      if (prev) updated[prev] = Math.max(0, (updated[prev] || 0) - 1);
      if (next) updated[next] = (updated[next] || 0) + 1;
      return updated;
    });

    setBusy(true);
    try {
      const res = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: rxKey,
          reaction: next,
          prevReaction: prev,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ok && data.counts) {
        setCounts(data.counts);
      }
    } catch {
      // keep optimistic state
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#14141f] border border-white/10 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#ffdd95]">
          Episode Vibe
        </span>
        <span className="text-[11px] text-white/50 hidden sm:inline">
          • React without spoilers
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {REACTIONS.map((item) => {
          const isActive = selected === item.id;
          const count = counts[item.id] || 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleReact(item.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isActive
                  ? "bg-[#ffdd95]/20 border-[#ffdd95] text-[#ffdd95] scale-[1.03]"
                  : "bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
              }`}
              title={item.label}
            >
              <span className="text-sm leading-none">{item.emoji}</span>
              <span className="hidden md:inline">{item.label}</span>
              <span className="text-[11px] opacity-80 tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
