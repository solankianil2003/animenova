const WATCHED_KEY = "animenova_watched_eps_v1";

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(WATCHED_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function getWatchedEpisodes(animeId) {
  if (!animeId) return [];
  const all = readAll();
  const list = all[String(animeId)];
  return Array.isArray(list) ? list : [];
}

export function markEpisodeWatched(animeId, episodeId) {
  if (!animeId || !episodeId) return [];
  const key = String(animeId);
  const ep = String(episodeId);
  const all = readAll();
  const current = Array.isArray(all[key]) ? all[key] : [];
  if (!current.includes(ep)) {
    const next = [...current, ep].slice(-500);
    all[key] = next;
    try {
      localStorage.setItem(WATCHED_KEY, JSON.stringify(all));
    } catch {
      // ignore quota errors
    }
    return next;
  }
  return current;
}
