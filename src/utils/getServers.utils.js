import { fetchAnikotoSeries } from "./anikotoSeries.utils";

export default async function getServers(animeId, episodeId) {
  try {
    const seriesData = await fetchAnikotoSeries(animeId);
    const rawEpisodes = seriesData?.episodes || [];
    const episode = rawEpisodes.find(
      (ep) => String(ep.episode_embed_id || ep.id) === String(episodeId)
    );

    const servers = [];
    const hasSub =
      Boolean(episode?.embed_url?.sub) ||
      (!episode?.embed_url?.dub && (seriesData?.anime?.is_sub > 0 || true));
    const hasDub =
      Boolean(episode?.embed_url?.dub) || seriesData?.anime?.is_dub > 0;

    if (hasSub) {
      servers.push({
        type: "sub",
        data_id: `sub-hd1-${episodeId}`,
        server_id: "1",
        serverName: "HD-1",
      });
    }

    if (hasDub) {
      servers.push({
        type: "dub",
        data_id: `dub-hd1-${episodeId}`,
        server_id: "2",
        serverName: "HD-1",
      });
    }

    return servers;
  } catch (error) {
    console.error("Error fetching servers:", error);
    return [];
  }
}
