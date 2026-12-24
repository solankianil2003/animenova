import {
  buildSlugId,
  fetchAnikotoCatalog,
  fetchAnikotoSeries,
  mapAnikotoCardItem,
} from "./anikotoSeries.utils";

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

    const [seriesData, catalog] = await Promise.all([
      fetchAnikotoSeries(targetId),
      catalogPromise,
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
      seasons: [],
    };
  } catch (error) {
    console.error("Error fetching anime info:", error);
    return null;
  }
}
