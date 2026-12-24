import axios from "axios";
import {
  fetchAnikotoSearchPool,
  fetchAnikotoSeries,
  filterAnikotoByKeyword,
  mapAnikotoCardItem,
  mapScrapedAnikotoItem,
} from "./anikotoSeries.utils";

const PER_PAGE = 24;

const getSearch = async (keyword, page = 1) => {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  try {
    const trimmed = (keyword || "").trim();
    if (!trimmed) {
      return { data: [], totalPage: 0 };
    }

    if (/^\d+$/.test(trimmed)) {
      const series = await fetchAnikotoSeries(trimmed);
      if (series?.anime) {
        return {
          data: [mapAnikotoCardItem(series.anime, 0)],
          totalPage: 1,
        };
      }
    }

    try {
      const res = await axios.get(
        `/anikoto-web/filter?keyword=${encodeURIComponent(
          trimmed
        )}&page=${currentPage}`
      );
      const list = res?.data?.data || [];
      if (list.length > 0) {
        return {
          data: list.map((item, idx) => mapScrapedAnikotoItem(item, idx)),
          totalPage: res?.data?.totalPages || 1,
        };
      }
    } catch {
      // Fall through to Anikoto API pool fallback
    }

    const pool = await fetchAnikotoSearchPool();
    const matched = filterAnikotoByKeyword(pool, trimmed);
    const totalPage = Math.max(1, Math.ceil(matched.length / PER_PAGE));
    const start = (currentPage - 1) * PER_PAGE;
    const paged = matched
      .slice(start, start + PER_PAGE)
      .map((item, idx) => mapAnikotoCardItem(item, start + idx));

    return {
      data: paged,
      totalPage: matched.length > 0 ? totalPage : 0,
    };
  } catch (err) {
    console.error("Error searching Anikoto anime:", err);
    return { data: [], totalPage: 0 };
  }
};

export default getSearch;
