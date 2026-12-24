import { buildSlugId, fetchAnikotoCatalog } from "./anikotoSeries.utils";

const getTopSearch = async () => {
  try {
    const storedData = localStorage.getItem("anikotoTopSearch");
    if (storedData) {
      const { data, timestamp } = JSON.parse(storedData);
      if (
        Array.isArray(data) &&
        data.length > 0 &&
        Date.now() - timestamp <= 24 * 60 * 60 * 1000
      ) {
        return data;
      }
    }

    const catalog = await fetchAnikotoCatalog();
    const results = [...catalog]
      .sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0))
      .slice(0, 10)
      .map((item) => ({
        title: item.title || item.alternative || "Unknown",
        link: `/detail/${buildSlugId(item)}`,
      }));

    if (results.length > 0) {
      localStorage.setItem(
        "anikotoTopSearch",
        JSON.stringify({ data: results, timestamp: Date.now() })
      );
    }
    return results;
  } catch (error) {
    console.error("Error fetching top search data:", error);
    return [];
  }
};

export default getTopSearch;
