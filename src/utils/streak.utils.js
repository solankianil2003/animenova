const STREAK_KEY = "animenova_watch_streak_v1";

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function getOtakuRank(episodesWatched = 0) {
  if (episodesWatched >= 100) return "Shadow Monarch";
  if (episodesWatched >= 50) return "Hashira";
  if (episodesWatched >= 20) return "Jonin";
  if (episodesWatched >= 5) return "Chunin";
  return "Genin";
}

export function getWatchStreak() {
  try {
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || "null");
    if (!raw || typeof raw !== "object") {
      return { days: 0, episodes: 0, rank: "Genin", lastDate: "" };
    }
    const today = getLocalDateKey();
    const yesterday = getYesterdayKey();
    const isAlive = raw.lastDate === today || raw.lastDate === yesterday;
    const days = isAlive ? Number(raw.days) || 0 : 0;
    const episodes = Number(raw.episodes) || 0;
    return {
      days,
      episodes,
      rank: getOtakuRank(episodes),
      lastDate: raw.lastDate || "",
    };
  } catch {
    return { days: 0, episodes: 0, rank: "Genin", lastDate: "" };
  }
}

export function recordEpisodeWatch() {
  try {
    const today = getLocalDateKey();
    const yesterday = getYesterdayKey();
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || "{}") || {};
    let days = Number(raw.days) || 0;
    const episodes = (Number(raw.episodes) || 0) + 1;

    if (raw.lastDate === today) {
      days = Math.max(1, days);
    } else if (raw.lastDate === yesterday) {
      days = Math.max(1, days) + 1;
    } else {
      days = 1;
    }

    const next = {
      days,
      episodes,
      lastDate: today,
    };
    localStorage.setItem(STREAK_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("animenova:streak-updated"));
    return { ...next, rank: getOtakuRank(episodes) };
  } catch {
    return { days: 1, episodes: 1, rank: "Genin", lastDate: "" };
  }
}
