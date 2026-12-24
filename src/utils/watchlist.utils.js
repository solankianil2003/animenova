const WATCHLIST_KEY = "animenova_watchlist";
const RATINGS_KEY = "animenova_ratings";

export const WATCHLIST_STATUSES = [
  { key: "watching", label: "Watching" },
  { key: "plan_to_watch", label: "Plan to Watch" },
  { key: "completed", label: "Completed" },
  { key: "on_hold", label: "On Hold" },
  { key: "dropped", label: "Dropped" },
];

export function getWatchlist() {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getWatchlistStatus(animeId) {
  const list = getWatchlist();
  const found = list.find((item) => String(item.id) === String(animeId));
  return found?.listStatus || null;
}

export function setWatchlistItem(anime, listStatus) {
  const list = getWatchlist().filter(
    (item) => String(item.id) !== String(anime.id)
  );
  if (listStatus) {
    list.unshift({
      id: anime.id,
      data_id: anime.data_id || anime.id,
      title: anime.title,
      japanese_title: anime.japanese_title || anime.title,
      poster: anime.poster,
      tvInfo: anime.tvInfo || anime.animeInfo?.tvInfo || {},
      listStatus,
      updatedAt: Date.now(),
    });
  }
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
  return list;
}

export function getAnimeRating(animeId) {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[String(animeId)] || null;
  } catch {
    return null;
  }
}

export function setAnimeRating(animeId, score) {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    if (score) {
      map[String(animeId)] = score;
    } else {
      delete map[String(animeId)];
    }
    localStorage.setItem(RATINGS_KEY, JSON.stringify(map));
    return score;
  } catch {
    return null;
  }
}
