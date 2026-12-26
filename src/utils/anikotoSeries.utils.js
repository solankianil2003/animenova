import axios from "axios";
import { decodeHtmlEntities } from "./text.utils";

export const ANIKOTO_BASE =
  import.meta.env.VITE_ANIKOTO_API_URL || "/anikoto-api";

const SERIES_CACHE_TTL = 5 * 60 * 1000;
const CATALOG_CACHE_TTL = 15 * 60 * 1000;
const seriesCache = new Map();
const inFlightRequests = new Map();
let catalogCache = null;
let catalogInFlight = null;
let searchPoolCache = null;
let searchPoolInFlight = null;

/**
 * Extract the numeric Anikoto ID from either a raw numeric ID or a slug-id
 * such as "the-classroom-of-a-black-cat-and-a-witch-8729".
 */
export function extractAnikotoId(slugOrId) {
  if (!slugOrId) return "";
  const str = String(slugOrId).trim();
  if (/^\d+$/.test(str)) return str;
  const match = str.match(/-(\d+)$/);
  return match ? match[1] : str;
}

/**
 * Build a URL-friendly "<slug>-<id>" identifier from an Anikoto anime object.
 */
export function buildSlugId(item) {
  const numericId = String(item?.id ?? "");
  const titleBase = (item?.title || item?.alternative || item?.slug || "anime")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return numericId ? `${titleBase || "anime"}-${numericId}` : titleBase;
}

/**
 * Map a raw Anikoto anime item into the card shape expected by Home,
 * CategoryCard, Cart, Sidecard, Trending, and Spotlight components.
 */
export function mapAnikotoCardItem(
  item,
  index = 0,
  { useBannerPoster = false } = {}
) {
  const showType = item.terms_by_type?.type?.[0] || "TV";
  const sub = item.is_sub > 0 ? item.is_sub : null;
  const dub = item.is_dub > 0 ? item.is_dub : null;
  const cleanDuration =
    item.duration && !["m", "?", "N/A"].includes(item.duration.trim())
      ? item.duration.trim()
      : "";
  const cleanScore =
    item.score && !["?", "N/A"].includes(String(item.score).trim())
      ? String(item.score).trim()
      : "";
  const metaBadge =
    cleanDuration ||
    (cleanScore ? `★ ${cleanScore}` : item.year ? String(item.year) : "HD");

  return {
    id: buildSlugId(item),
    data_id: String(item.id),
    number: index + 1,
    title: decodeHtmlEntities(item.title || item.alternative || "Unknown"),
    japanese_title: decodeHtmlEntities(item.native || item.title || ""),
    poster:
      (useBannerPoster && item.background_image) ||
      item.poster ||
      item.background_image ||
      "",
    background_image: item.background_image || item.poster || "",
    description: decodeHtmlEntities(item.description || ""),
    duration: metaBadge,
    adultContent: item.rating === "Rx" || item.rating === "R+",
    tvInfo: {
      showType,
      duration: metaBadge,
      releaseDate: item.aired || (item.year ? String(item.year) : ""),
      quality: "HD",
      rating: item.score || item.rating || "",
      sub,
      dub,
      episodeInfo: {
        sub,
        dub,
      },
    },
  };
}

/**
 * Map a scraped Anikoto web listing item into the standard card shape.
 */
export function mapScrapedAnikotoItem(item, index = 0) {
  const cleanScore =
    item.score && !["?", "N/A"].includes(String(item.score).trim())
      ? String(item.score).trim()
      : "";
  const metaBadge = cleanScore ? `★ ${cleanScore}` : "HD";
  return {
    id: buildSlugId(item),
    data_id: String(item.id),
    number: index + 1,
    title: decodeHtmlEntities(item.title || "Unknown"),
    japanese_title: decodeHtmlEntities(item.japanese_title || item.title || ""),
    poster: item.poster || "",
    background_image: item.poster || "",
    description: item.genres?.length ? `Genres: ${item.genres.join(", ")}` : "",
    duration: metaBadge,
    adultContent: false,
    tvInfo: {
      showType: item.showType || "TV",
      duration: metaBadge,
      releaseDate: "",
      quality: "HD",
      rating: item.score || "",
      sub: item.sub,
      dub: item.dub,
      episodeInfo: {
        sub: item.sub,
        dub: item.dub,
      },
    },
  };
}

/**
 * Fetch and cache the first two pages of Anikoto's recent-anime catalog
 * for Home sections and similarity-based recommendations.
 */
export async function fetchAnikotoCatalog() {
  if (
    catalogCache &&
    Date.now() - catalogCache.timestamp < CATALOG_CACHE_TTL
  ) {
    return catalogCache.data;
  }

  if (catalogInFlight) {
    return catalogInFlight;
  }

  catalogInFlight = Promise.all([
    axios.get(`${ANIKOTO_BASE}/recent-anime?page=1&per_page=30`),
    axios.get(`${ANIKOTO_BASE}/recent-anime?page=2&per_page=30`),
  ])
    .then(([page1Res, page2Res]) => {
      const items = [
        ...(page1Res?.data?.data || []),
        ...(page2Res?.data?.data || []),
      ];
      if (items.length > 0) {
        catalogCache = { data: items, timestamp: Date.now() };
      }
      return items;
    })
    .finally(() => {
      catalogInFlight = null;
    });

  return catalogInFlight;
}

/**
 * Fetch and cache a larger 5-page (150-item) Anikoto pool for client-side
 * search and live search suggestions, reusing the 2-page catalog if cached.
 */
export async function fetchAnikotoSearchPool() {
  if (
    searchPoolCache &&
    Date.now() - searchPoolCache.timestamp < CATALOG_CACHE_TTL
  ) {
    return searchPoolCache.data;
  }

  if (searchPoolInFlight) {
    return searchPoolInFlight;
  }

  searchPoolInFlight = Promise.all([
    fetchAnikotoCatalog(),
    axios.get(`${ANIKOTO_BASE}/recent-anime?page=3&per_page=30`),
    axios.get(`${ANIKOTO_BASE}/recent-anime?page=4&per_page=30`),
    axios.get(`${ANIKOTO_BASE}/recent-anime?page=5&per_page=30`),
  ])
    .then(([firstTwo, p3, p4, p5]) => {
      const seen = new Set();
      const merged = [
        ...(firstTwo || []),
        ...(p3?.data?.data || []),
        ...(p4?.data?.data || []),
        ...(p5?.data?.data || []),
      ].filter((item) => {
        if (!item?.id || seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      if (merged.length > 0) {
        searchPoolCache = { data: merged, timestamp: Date.now() };
      }
      return merged;
    })
    .finally(() => {
      searchPoolInFlight = null;
    });

  return searchPoolInFlight;
}

/**
 * Filter Anikoto anime items by keyword against titles, slug, and genres.
 */
export function filterAnikotoByKeyword(items, keyword) {
  const q = (keyword || "").trim().toLowerCase();
  if (!q) return [];

  return items
    .map((item) => {
      const title = (item.title || "").toLowerCase();
      const alt = (item.alternative || "").toLowerCase();
      const titles = (item.titles || "").toLowerCase();
      const nativeTitle = (item.native || "").toLowerCase();
      const slug = (item.slug || "").toLowerCase();
      const genres = (item.terms_by_type?.genre || []).join(" ").toLowerCase();

      let rank = 0;
      if (title === q || alt === q) rank = 100;
      else if (title.startsWith(q) || alt.startsWith(q)) rank = 70;
      else if (title.includes(q) || alt.includes(q)) rank = 50;
      else if (
        titles.includes(q) ||
        nativeTitle.includes(q) ||
        slug.includes(q)
      )
        rank = 30;
      else if (genres.includes(q)) rank = 15;

      return { item, rank };
    })
    .filter(({ rank }) => rank > 0)
    .sort(
      (a, b) =>
        b.rank - a.rank ||
        (parseFloat(b.item.score) || 0) - (parseFloat(a.item.score) || 0)
    )
    .map(({ item }) => item);
}

/**
 * Fetch and cache an Anikoto series payload by ID or slug-id so info,
 * episodes, servers, and schedule helpers reuse a single request.
 */
export async function fetchAnikotoSeries(idOrSlug) {
  const numericId = extractAnikotoId(idOrSlug);
  if (!numericId) return null;

  const cached = seriesCache.get(numericId);
  if (cached && Date.now() - cached.timestamp < SERIES_CACHE_TTL) {
    return cached.data;
  }

  if (inFlightRequests.has(numericId)) {
    return inFlightRequests.get(numericId);
  }

  const request = axios
    .get(`${ANIKOTO_BASE}/series/${numericId}`)
    .then((res) => {
      const payload = res?.data?.data || null;
      if (payload) {
        seriesCache.set(numericId, { data: payload, timestamp: Date.now() });
      }
      return payload;
    })
    .finally(() => {
      inFlightRequests.delete(numericId);
    });

  inFlightRequests.set(numericId, request);
  return request;
}
