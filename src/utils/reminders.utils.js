const REMINDERS_KEY = "animenova_episode_reminders_v1";

export function getEpisodeReminders() {
  try {
    const raw = JSON.parse(localStorage.getItem(REMINDERS_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function isReminderSet(animeId) {
  if (!animeId) return false;
  return getEpisodeReminders().some((r) => String(r.id) === String(animeId));
}

export function toggleEpisodeReminder(item) {
  if (!item?.id) return { added: false, list: getEpisodeReminders() };
  const list = getEpisodeReminders();
  const idx = list.findIndex((r) => String(r.id) === String(item.id));
  let added = false;
  let next;
  if (idx >= 0) {
    next = list.filter((_, i) => i !== idx);
  } else {
    added = true;
    next = [
      {
        id: item.id,
        title: item.title || "Anime",
        episodeNo: item.episode_no || item.episodeNo || "",
        airTime: item.airTime || "",
        savedAt: Date.now(),
      },
      ...list,
    ].slice(0, 50);
  }
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("animenova:reminders-changed"));
  } catch {
    // ignore storage quota errors
  }
  return { added, list: next };
}

export function formatCountdown(targetDateMs) {
  const diff = Number(targetDateMs) - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  parts.push(`${String(hrs).padStart(2, "0")}h`);
  parts.push(`${String(mins).padStart(2, "0")}m`);
  parts.push(`${String(secs).padStart(2, "0")}s`);
  return parts.join(" ");
}
