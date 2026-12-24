import { fetchAnikotoSeries } from "./anikotoSeries.utils";

export default async function getEpisodes(id) {
  try {
    const seriesData = await fetchAnikotoSeries(id);
    const rawEpisodes = seriesData?.episodes || [];

    const episodes = rawEpisodes.map((ep) => {
      const embedId = ep.episode_embed_id || String(ep.id);
      return {
        id: `${id}?ep=${embedId}`,
        episode_no: ep.number,
        title: ep.title || `Episode ${ep.number}`,
        japanese_title: ep.jp_title || ep.title || `Episode ${ep.number}`,
        filler: false,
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
