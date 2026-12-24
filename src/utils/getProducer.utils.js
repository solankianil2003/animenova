import {
  fetchAnikotoSearchPool,
  mapAnikotoCardItem,
} from "./anikotoSeries.utils";

const PER_PAGE = 24;

function normalizeToken(value) {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const getProducer = async (producer, page = 1) => {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  try {
    const target = normalizeToken(producer);
    const pool = await fetchAnikotoSearchPool();
    const filtered = pool.filter((item) => {
      const studios = item.terms_by_type?.studios || [];
      const producers = item.terms_by_type?.producers || [];
      return [...studios, ...producers].some(
        (name) => normalizeToken(name) === target
      );
    });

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
    console.error("Error fetching producer info:", err);
    return { data: [], totalPages: 1 };
  }
};

export default getProducer;
