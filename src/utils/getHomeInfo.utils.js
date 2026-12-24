import {
  fetchAnikotoCatalog,
  mapAnikotoCardItem as mapAnikotoItem,
} from "./anikotoSeries.utils";
import { categoryRoutes } from "./category.utils";

const CACHE_KEY = "anikotoHomeInfoCacheV6";
const CACHE_DURATION = 15 * 60 * 1000;

export default async function getHomeInfo() {
  const currentTime = Date.now();

  try {
    const cachedRaw = localStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cachedData = JSON.parse(cachedRaw);
      const isValidCache =
        cachedData?.data &&
        Object.keys(cachedData.data).length > 0 &&
        currentTime - cachedData.timestamp < CACHE_DURATION;

      if (isValidCache) {
        return cachedData.data;
      }
    }
  } catch {
    localStorage.removeItem(CACHE_KEY);
  }

  const rawItems = await fetchAnikotoCatalog();
  if (rawItems.length === 0) {
    return null;
  }

  const byScoreDesc = [...rawItems].sort(
    (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)
  );

  const spotlightRaw = rawItems.filter((item) => item.background_image);
  const spotlights = (spotlightRaw.length > 0 ? spotlightRaw : rawItems)
    .slice(0, 8)
    .map((item, idx) => mapAnikotoItem(item, idx, { useBannerPoster: true }));

  const trending = byScoreDesc
    .slice(0, 12)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const airingRaw = rawItems.filter(
    (item) => item.status === "Currently Airing"
  );
  const top_airing = (airingRaw.length > 0 ? airingRaw : rawItems)
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const most_popular = byScoreDesc
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const most_favorite = [...byScoreDesc]
    .reverse()
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const completedRaw = rawItems.filter(
    (item) => item.status === "Finished Airing"
  );
  const latest_completed = (completedRaw.length > 0 ? completedRaw : rawItems)
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const latest_episode = rawItems
    .slice(0, 12)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const recently_added = [...rawItems]
    .sort((a, b) => (b.id || 0) - (a.id || 0))
    .slice(0, 12)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const upcomingRaw = rawItems.filter(
    (item) =>
      item.status === "Not yet aired" || Boolean(item.next_air_schedule_time)
  );
  const top_upcoming = (upcomingRaw.length > 0 ? upcomingRaw : rawItems)
    .slice(0, 12)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const todayTopRaw = [...airingRaw].sort(
    (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)
  );
  const todayList = (todayTopRaw.length >= 10 ? todayTopRaw : rawItems)
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const weekPool = rawItems.slice(0, 35);
  const weekList = [...weekPool]
    .sort((a, b) => {
      const scoreDiff = (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (Number(b.episodes_count) || 0) - (Number(a.episodes_count) || 0);
    })
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const monthList = byScoreDesc
    .slice(0, 10)
    .map((item, idx) => mapAnikotoItem(item, idx));

  const topten = {
    today: todayList,
    week: weekList,
    month: monthList,
  };

  const genreSet = new Set();
  rawItems.forEach((item) => {
    item.terms_by_type?.genre?.forEach((g) => {
      if (g) genreSet.add(g.toLowerCase().replace(/\s+/g, "-"));
    });
  });
  categoryRoutes.forEach((route) => {
    if (route.startsWith("genre/")) {
      genreSet.add(route.slice("genre/".length));
    }
  });

  const finalData = {
    spotlights,
    trending,
    topten,
    todaySchedule: [],
    top_airing,
    most_popular,
    most_favorite,
    latest_completed,
    latest_episode,
    top_upcoming,
    recently_added,
    genres: Array.from(genreSet),
  };

  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({
      data: finalData,
      timestamp: currentTime,
    })
  );

  return finalData;
}
