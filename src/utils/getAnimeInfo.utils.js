import axios from "axios";
import {
  buildSlugId,
  fetchAnikotoCatalog,
  fetchAnikotoSearchPool,
  fetchAnikotoSeries,
  mapAnikotoCardItem,
} from "./anikotoSeries.utils";
import { decodeHtmlEntities } from "./text.utils";

function extractFranchiseBase(title = "") {
  const clean = decodeHtmlEntities(title)
    .replace(/\b(season|part|cour)\s*\d+\b/gi, "")
    .replace(/\b\d+(st|nd|rd|th)\s*season\b/gi, "")
    .split(":")[0]
    .trim();
  return clean.length >= 5 ? clean.toLowerCase() : "";
}

async function buildFranchiseSeasons(anime, catalog = []) {
  const base = extractFranchiseBase(anime?.title || "");
  if (!base) return [];

  let sourceList = Array.isArray(catalog) ? catalog : [];
  const matchesBase = (item) => {
    const candidate = decodeHtmlEntities(item?.title || "").toLowerCase();
    return (
      candidate === base ||
      candidate.startsWith(`${base} `) ||
      candidate.startsWith(`${base}:`)
    );
  };

  let related = sourceList.filter(matchesBase);
  if (related.length <= 1) {
    try {
      const res = await axios.get(
        `/anikoto-web/filter?keyword=${encodeURIComponent(base)}&page=1`
      );
      const scraped = res?.data?.data || [];
      if (scraped.length > 0) {
        related = scraped.filter(matchesBase);
      }
    } catch {
      // keep catalog fallback
    }
  }

  if (related.length <= 1) return [];

  const seenIds = new Set();
  const deduped = related.filter((item) => {
    const idKey = String(item?.id || "");
    if (!idKey || seenIds.has(idKey)) return false;
    seenIds.add(idKey);
    return true;
  });

  if (deduped.length <= 1) return [];

  deduped.sort((a, b) => {
    const ya = Number(a?.year) || 9999;
    const yb = Number(b?.year) || 9999;
    if (ya !== yb) return ya - yb;
    return Number(a?.id || 0) - Number(b?.id || 0);
  });

  return deduped.slice(0, 8).map((item) => ({
    id: buildSlugId(item),
    season: decodeHtmlEntities(item.title || item.alternative || "Season"),
    season_poster: item.poster || item.background_image || "",
  }));
}

function buildRecommendations(anime, catalog) {
  if (!Array.isArray(catalog) || catalog.length === 0) {
    return { recommended: [], related: [] };
  }

  const targetGenres = new Set(
    (anime.terms_by_type?.genre || []).map((g) => g.toLowerCase())
  );
  const targetStudios = new Set(
    (anime.terms_by_type?.studios || []).map((s) => s.toLowerCase())
  );
  const targetType = anime.terms_by_type?.type?.[0]?.toLowerCase() || "";

  const scored = catalog
    .filter((item) => String(item.id) !== String(anime.id))
    .map((item) => {
      const itemGenres = item.terms_by_type?.genre || [];
      const sharedGenres = itemGenres.filter((g) =>
        targetGenres.has(g.toLowerCase())
      ).length;
      const sameStudio = (item.terms_by_type?.studios || []).some((s) =>
        targetStudios.has(s.toLowerCase())
      )
        ? 2
        : 0;
      const sameType =
        (item.terms_by_type?.type?.[0]?.toLowerCase() || "") === targetType
          ? 1
          : 0;
      const scoreTiebreaker = (parseFloat(item.score) || 0) * 0.1;

      return {
        item,
        similarity: sharedGenres * 3 + sameStudio + sameType + scoreTiebreaker,
      };
    })
    .sort((a, b) => b.similarity - a.similarity);

  const recommended = scored
    .slice(0, 12)
    .map(({ item }, idx) => mapAnikotoCardItem(item, idx));
  const related = scored
    .slice(12, 18)
    .map(({ item }, idx) => mapAnikotoCardItem(item, idx));

  return { recommended, related };
}

export default async function fetchAnimeInfo(id, random = false) {
  try {
    let targetId = id;
    const catalogPromise = fetchAnikotoCatalog().catch(() => []);

    if (random) {
      const catalog = await catalogPromise;
      if (catalog.length === 0) return null;
      targetId = catalog[Math.floor(Math.random() * catalog.length)].id;
    }

    const [seriesData, catalog, searchPool] = await Promise.all([
      fetchAnikotoSeries(targetId),
      catalogPromise,
      fetchAnikotoSearchPool().catch(() => []),
    ]);

    const anime = seriesData?.anime;
    if (!anime) return null;

    const showType = anime.terms_by_type?.type?.[0] || "TV";
    const sub = anime.is_sub > 0 ? anime.is_sub : null;
    const dub = anime.is_dub > 0 ? anime.is_dub : null;
    const cleanDuration =
      anime.duration && !["m", "?", "N/A"].includes(anime.duration.trim())
        ? anime.duration.trim()
        : "";
    const { recommended, related } = buildRecommendations(anime, catalog);

    const seasons = await buildFranchiseSeasons(
      anime,
      searchPool?.length ? searchPool : catalog
    );

    return {
      data: {
        id: buildSlugId(anime),
        data_id: String(anime.id),
        title: anime.title || anime.alternative || "Unknown",
        japanese_title: anime.native || anime.title || "",
        poster: anime.poster || anime.background_image || "",
        showType,
        adultContent: anime.rating === "Rx" || anime.rating === "R+",
        charactersVoiceActors: [],
        recommended_data: recommended,
        related_data: related,
        animeInfo: {
          Overview: anime.description || "",
          Japanese: anime.native || "",
          Synonyms: anime.alternative || anime.titles || "",
          Aired: anime.aired || "",
          Premiered:
            anime.season && anime.year
              ? `${anime.season} ${anime.year}`
              : anime.year
              ? String(anime.year)
              : "",
          Duration: cleanDuration,
          Status: anime.status || "",
          "MAL Score": anime.score || "",
          Genres: anime.terms_by_type?.genre || [],
          Studios: anime.terms_by_type?.studios || [],
          Producers: anime.terms_by_type?.producers || [],
          tvInfo: {
            rating: anime.rating || "",
            quality: "HD",
            sub,
            dub,
            showType,
            duration: cleanDuration,
          },
        },
      },
      seasons,
    };
  } catch (error) {
    console.error("Error fetching anime info:", error);
    return null;
  }
}
