import { fetchAnikotoSeries } from "./anikotoSeries.utils";

const getNextEpisodeSchedule = async (id) => {
  try {
    const seriesData = await fetchAnikotoSeries(id);
    const timestamp = seriesData?.anime?.next_air_schedule_time;
    if (!timestamp) return null;

    return {
      nextEpisodeSchedule: new Date(timestamp * 1000).toISOString(),
    };
  } catch (err) {
    console.error("Error fetching next episode schedule:", err);
    return null;
  }
};

export default getNextEpisodeSchedule;
