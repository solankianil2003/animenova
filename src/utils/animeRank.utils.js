export const ANIME_RANKS = [
  { min: 0, title: "Genin", badge: "🥷", color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/30" },
  { min: 4, title: "Chunin", badge: "⚡", color: "text-sky-300 bg-sky-500/15 border-sky-400/30" },
  { min: 10, title: "Jonin", badge: "🔥", color: "text-violet-300 bg-violet-500/15 border-violet-400/30" },
  { min: 20, title: "Hashira", badge: "⚔️", color: "text-amber-300 bg-amber-500/15 border-amber-400/30" },
  { min: 35, title: "Pirate King", badge: "👑", color: "text-[#ffe0a6] bg-[#ffe0a6]/15 border-[#ffe0a6]/40" },
];

export function computeAnimeRank({ watchlist = [], ratings = {}, continueCount = 0 }) {
  const completedCount = watchlist.filter((w) => w.listStatus === "completed").length;
  const ratedCount = Object.keys(ratings || {}).length;
  const points = watchlist.length + completedCount * 2 + ratedCount + continueCount;

  let current = ANIME_RANKS[0];
  let next = ANIME_RANKS[1];

  for (let i = 0; i < ANIME_RANKS.length; i++) {
    if (points >= ANIME_RANKS[i].min) {
      current = ANIME_RANKS[i];
      next = ANIME_RANKS[i + 1] || null;
    }
  }

  return {
    ...current,
    points,
    nextRank: next,
    pointsToNext: next ? Math.max(0, next.min - points) : 0,
  };
}
