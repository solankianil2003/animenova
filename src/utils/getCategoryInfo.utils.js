import axios from "axios";
import {
  fetchAnikotoSearchPool,
  mapAnikotoCardItem,
  mapScrapedAnikotoItem,
} from "./anikotoSeries.utils";

const PER_PAGE = 24;

function normalizeToken(value) {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveAnikotoWebPath(rawPath) {
  const path = (rawPath || "").replace(/^\/+|\/+$/g, "");
  const lower = path.toLowerCase();

  if (lower.startsWith("genre/")) {
    return `/genre/${normalizeToken(lower.slice("genre/".length))}`;
  }
  if (lower === "az-list" || lower.startsWith("az-list/")) {
    const suffix = lower === "az-list" ? "" : path.slice("az-list/".length);
    if (!suffix || suffix.toLowerCase() === "all") return "/az-list";
    if (suffix.toLowerCase() === "other") return "/az-list/other";
    if (suffix === "0-9") return "/az-list/0-9";
    return `/az-list/${suffix.toUpperCase()}`;
  }

  const routeMap = {
    "most-popular": "/most-viewed",
    "top-airing": "/ongoing",
    completed: "/completed",
    "recently-updated": "/recently-updated",
    "recently-added": "/recently-added",
    "top-upcoming": "/upcoming",
    movie: "/type/movie",
    tv: "/type/tv",
    ova: "/type/ova",
    ona: "/type/ona",
    special: "/type/special",
  };

  return routeMap[lower] || null;
}

function filterByCategoryPath(items, rawPath) {
  const path = (rawPath || "").toLowerCase().replace(/^\/+|\/+$/g, "");

  if (path.startsWith("genre/")) {
    const targetGenre = normalizeToken(path.slice("genre/".length));
    return items.filter((item) =>
      (item.terms_by_type?.genre || []).some(
        (g) => normalizeToken(g) === targetGenre
      )
    );
  }

  if (path === "az-list" || path.startsWith("az-list/")) {
    const letter = path === "az-list" ? "all" : path.slice("az-list/".length);
    const sorted = [...items].sort((a, b) =>
      (a.title || "").localeCompare(b.title || "")
    );
    if (letter === "all" || !letter) return sorted;
    if (letter === "0-9") {
      return sorted.filter((item) => /^[0-9]/.test((item.title || "").trim()));
    }
    if (letter === "other") {
      return sorted.filter(
        (item) => !/^[a-z0-9]/i.test((item.title || "").trim())
      );
    }
    return sorted.filter((item) =>
      (item.title || "").trim().toLowerCase().startsWith(letter)
    );
  }

  switch (path) {
    case "top-airing":
      return items.filter((item) => item.status === "Currently Airing");
    case "most-popular":
    case "most-favorite":
      return [...items].sort(
        (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0)
      );
    case "completed":
      return items.filter((item) => item.status === "Finished Airing");
    case "recently-updated":
      return items;
    case "recently-added":
      return [...items].sort((a, b) => (b.id || 0) - (a.id || 0));
    case "top-upcoming":
      return items.filter(
        (item) =>
          item.status === "Not yet aired" || Boolean(item.next_air_schedule_time)
      );
    case "subbed-anime":
      return items.filter((item) => Number(item.is_sub) > 0);
    case "dubbed-anime":
      return items.filter((item) => Number(item.is_dub) > 0);
    case "movie":
    case "special":
    case "ova":
    case "ona":
    case "tv":
      return items.filter((item) =>
        (item.terms_by_type?.type || []).some(
          (t) => normalizeToken(t) === path
        )
      );
    default:
      return items;
  }
}

const getCategoryInfo = async (path, page = 1) => {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  try {
    const webPath = resolveAnikotoWebPath(path);
    if (webPath) {
      try {
        const res = await axios.get(
          `/anikoto-web${webPath}?page=${currentPage}`
        );
        const list = res?.data?.data || [];
        if (list.length > 0) {
          return {
            data: list.map((item, idx) => mapScrapedAnikotoItem(item, idx)),
            totalPages: res?.data?.totalPages || 1,
          };
        }
      } catch {
        // Fall through to Anikoto API pool fallback
      }
    }

    const pool = await fetchAnikotoSearchPool();
    const filtered = filterByCategoryPath(pool, path);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const start = (currentPage - 1) * PER_PAGE;
    const paged = filtered
      .slice(start, start + PER_PAGE)
      .map((item, idx) => mapAnikotoCardItem(item, start + idx));

    return {
      data: paged,
      totalPages,
    };
  } catch (err) {
    console.error("Error fetching category info:", err);
    return { data: [], totalPages: 1 };
  }
};

export default getCategoryInfo;
