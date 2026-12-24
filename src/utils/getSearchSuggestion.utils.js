import axios from "axios";
import {
  buildSlugId,
  fetchAnikotoSearchPool,
  filterAnikotoByKeyword,
} from "./anikotoSeries.utils";

const getSearchSuggestion = async (keyword) => {
  try {
    const trimmed = (keyword || "").trim();
    if (!trimmed) return [];

    try {
      const res = await axios.get(
        `/anikoto-web/filter?keyword=${encodeURIComponent(trimmed)}&page=1`
      );
      const list = res?.data?.data || [];
      if (list.length > 0) {
        return list.slice(0, 6).map((item) => ({
          id: buildSlugId(item),
          title: item.title || "Unknown",
          japanese_title: item.japanese_title || "",
          poster: item.poster || "",
          releaseDate: item.score ? `★ ${item.score}` : "HD",
          showType: item.showType || "TV",
          duration: item.sub ? `${item.sub} eps` : "N/A",
        }));
      }
    } catch {
      // Fall through to Anikoto API pool fallback
    }

    const pool = await fetchAnikotoSearchPool();
    const matched = filterAnikotoByKeyword(pool, trimmed).slice(0, 6);

    return matched.map((item) => ({
      id: buildSlugId(item),
      title: item.title || item.alternative || "Unknown",
      japanese_title: item.native || item.alternative || "",
      poster: item.poster || item.background_image || "",
      releaseDate: item.aired || (item.year ? String(item.year) : "N/A"),
      showType: item.terms_by_type?.type?.[0] || "TV",
      duration: item.duration || "N/A",
    }));
  } catch (err) {
    console.error("Error fetching search suggestions:", err);
    return [];
  }
};

export default getSearchSuggestion;
