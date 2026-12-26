import { fetchAnikotoSeries } from "./anikotoSeries.utils";
import { decodeHtmlEntities } from "./text.utils";

const jikanFillerCache = new Map();

// Instant built-in filler ranges for top long-running anime (by MAL ID)
const KNOWN_FILLER_RANGES = {
  "20": [[26, 26], [97, 97], [101, 106], [136, 219]], // Naruto
  "1735": [
    [57, 71], [90, 112], [144, 151], [170, 171], [176, 196], [223, 242],
    [257, 260], [271, 271], [279, 281], [284, 295], [303, 320], [347, 361],
    [376, 377], [388, 390], [394, 413], [416, 417], [422, 423], [427, 450],
    [464, 468], [480, 483],
  ], // Naruto Shippuden
  "269": [
    [33, 33], [50, 50], [64, 108], [128, 137], [147, 149], [168, 189],
    [204, 205], [213, 214], [228, 265], [287, 287], [298, 299], [303, 305],
    [311, 341], [355, 355],
  ], // Bleach
  "21": [
    [54, 60], [98, 99], [102, 102], [131, 143], [196, 206], [220, 224],
    [279, 283], [291, 292], [303, 303], [317, 319], [326, 335], [382, 384],
    [406, 407], [426, 429], [457, 458], [492, 492], [542, 542], [575, 578],
    [590, 590], [626, 627], [747, 750], [780, 782], [895, 896], [907, 907],
    [1029, 1030],
  ], // One Piece
  "34572": [[29, 29], [66, 66], [82, 82], [102, 102], [123, 125], [131, 157]], // Black Clover
  "34566": [
    [16, 17], [33, 33], [40, 41], [48, 50], [67, 69], [96, 97],
    [112, 119], [138, 140], [152, 156], [231, 232], [256, 281],
  ], // Boruto
};

function buildKnownFillerSet(malId) {
  const ranges = KNOWN_FILLER_RANGES[String(malId || "")];
  const set = new Set();
  if (!ranges) return set;
  for (const [start, end] of ranges) {
    for (let ep = start; ep <= end; ep++) {
      set.add(ep);
    }
  }
  return set;
}

async function fetchJikanFillerSet(malId, expectedCount = 0) {
  if (!malId) return new Set();
  const key = String(malId);
  const known = buildKnownFillerSet(key);
  if (known.size > 0) return known;
  if (jikanFillerCache.has(key)) return jikanFillerCache.get(key);

  const fillerSet = new Set();
  try {
    const fetchPage = async (page) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(
          `https://api.jikan.moe/v4/anime/${encodeURIComponent(
            key
          )}/episodes?page=${page}`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok) return null;
        return res.json();
      } catch {
        clearTimeout(timer);
        return null;
      }
    };

    const page1 = await fetchPage(1);
    const addFillers = (payload) => {
      const list = Array.isArray(payload?.data) ? payload.data : [];
      list.forEach((item) => {
        if (item?.filler && item?.mal_id) {
          fillerSet.add(Number(item.mal_id));
        }
      });
    };
    addFillers(page1);

    if (page1?.pagination?.has_next_page && expectedCount > 100) {
      const page2 = await fetchPage(2);
      addFillers(page2);
    }
  } catch {
    // Graceful fallback if Jikan is unreachable
  }

  jikanFillerCache.set(key, fillerSet);
  return fillerSet;
}

export default async function getEpisodes(id) {
  try {
    const seriesData = await fetchAnikotoSeries(id);
    const rawEpisodes = seriesData?.episodes || [];
    const malId = seriesData?.anime?.mal_id;
    const fillerSet = await fetchJikanFillerSet(malId, rawEpisodes.length);

    const episodes = rawEpisodes.map((ep) => {
      const embedId = ep.episode_embed_id || String(ep.id);
      const rawTitle = ep.title || `Episode ${ep.number}`;
      const rawJpTitle = ep.jp_title || ep.title || `Episode ${ep.number}`;
      return {
        id: `${id}?ep=${embedId}`,
        episode_no: ep.number,
        title: decodeHtmlEntities(rawTitle),
        japanese_title: decodeHtmlEntities(rawJpTitle),
        filler: fillerSet.has(Number(ep.number)),
        episode_embed_id: embedId,
        embed_url: ep.embed_url || {},
      };
    });

    return {
      totalEpisodes: episodes.length,
      episodes,
    };
  } catch (error) {
    console.error("Error fetching episodes:", error);
    return { totalEpisodes: 0, episodes: [] };
  }
}
