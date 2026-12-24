import {
  buildSlugId,
  extractAnikotoId,
  fetchAnikotoCatalog,
  fetchAnikotoSeries,
} from "./anikotoSeries.utils";

function mapAnimeToQtip(anime) {
  return {
    title: anime.title || anime.alternative || "Unknown",
    rating: anime.score || "",
    quality: "HD",
    subCount: anime.is_sub > 0 ? anime.is_sub : null,
    dubCount: anime.is_dub > 0 ? anime.is_dub : null,
    episodeCount: anime.episodes || null,
    type: anime.terms_by_type?.type?.[0] || "TV",
    description: anime.description || "",
    japaneseTitle: anime.native || "",
    Synonyms: anime.alternative || anime.titles || "",
    airedDate: anime.aired || "",
    status: anime.status || "",
    genres: anime.terms_by_type?.genre || [],
    watchLink: `/watch/${buildSlugId(anime)}`,
  };
}

const getQtip = async (id) => {
  try {
    const numericId = extractAnikotoId(id);
    if (!numericId) return null;

    const catalog = await fetchAnikotoCatalog().catch(() => []);
    const fromCatalog = catalog.find(
      (item) => String(item.id) === String(numericId)
    );
    if (fromCatalog) {
      return mapAnimeToQtip(fromCatalog);
    }

    const seriesData = await fetchAnikotoSeries(numericId);
    if (!seriesData?.anime) return null;
    return mapAnimeToQtip(seriesData.anime);
  } catch (err) {
    console.error("Error fetching qtip info:", err);
    return null;
  }
};

export default getQtip;
