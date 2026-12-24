const VIEWS_STORAGE_KEY = "animenova_watch_views_v1";

/**
 * Records a view for an anime on the Watch page at most once per browser session.
 * Page refreshes keep sessionStorage intact (no increment), while closing and
 * reopening the browser clears sessionStorage so a returning visit increments by 1.
 */
export function recordWatchView(animeId, episodeId) {
  if (!animeId) return 0;

  const normalizedId = String(animeId);
  const sessionKey = `animenova_viewed_session_${normalizedId}${
    episodeId ? `_${episodeId}` : ""
  }`;

  let counts = {};
  try {
    counts = JSON.parse(localStorage.getItem(VIEWS_STORAGE_KEY) || "{}") || {};
  } catch {
    counts = {};
  }

  const currentCount = Number(counts[normalizedId]) || 0;

  try {
    if (!sessionStorage.getItem(sessionKey)) {
      const nextCount = currentCount + 1;
      counts[normalizedId] = nextCount;
      localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(counts));
      sessionStorage.setItem(sessionKey, "1");
      return nextCount;
    }
  } catch {
    // Ignore storage quota/privacy-mode errors
  }

  return currentCount;
}

export function formatViewCount(count) {
  const n = Number(count) || 0;
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M views`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K views`;
  }
  return `${n} ${n === 1 ? "view" : "views"}`;
}
