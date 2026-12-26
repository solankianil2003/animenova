function buildSlugId(item) {
  const numericId = String(item?.id ?? "");
  const titleBase = (item?.title || item?.alternative || item?.slug || "anime")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return numericId ? `${titleBase || "anime"}-${numericId}` : titleBase;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const STATIC_PATHS = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/home", priority: "1.0", changefreq: "hourly" },
  { path: "/schedule", priority: "0.9", changefreq: "hourly" },
  { path: "/filter", priority: "0.8", changefreq: "daily" },
  { path: "/mood", priority: "0.8", changefreq: "daily" },
  { path: "/watch2gether", priority: "0.8", changefreq: "hourly" },
  { path: "/tv", priority: "0.7", changefreq: "weekly" },
  { path: "/tv-guide", priority: "0.6", changefreq: "monthly" },
  { path: "/top-airing", priority: "0.8", changefreq: "daily" },
  { path: "/most-popular", priority: "0.8", changefreq: "daily" },
  { path: "/most-favorite", priority: "0.8", changefreq: "daily" },
  { path: "/completed", priority: "0.8", changefreq: "daily" },
  { path: "/recently-updated", priority: "0.9", changefreq: "hourly" },
  { path: "/recently-added", priority: "0.8", changefreq: "daily" },
  { path: "/top-upcoming", priority: "0.8", changefreq: "daily" },
  { path: "/movie", priority: "0.8", changefreq: "daily" },
  { path: "/tv-series", priority: "0.8", changefreq: "daily" },
  { path: "/subbed-anime", priority: "0.8", changefreq: "daily" },
  { path: "/dubbed-anime", priority: "0.8", changefreq: "daily" },
  { path: "/az-list", priority: "0.7", changefreq: "weekly" },
];

export default async function handler(req, res) {
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "animenova.buzz")
    .split(",")[0]
    .trim()
    .replace(/^www\./i, "");
  const baseUrl = host.includes("localhost") ? `http://${host}` : `https://${host}`;
  const today = new Date().toISOString().split("T")[0];

  const animeSlugs = new Set();
  try {
    const endpoints = [
      ...[1, 2, 3, 4, 5].map((p) => `https://anikotoapi.site/recent-anime?page=${p}`),
      ...[1, 2, 3].map((p) => `https://anikotoapi.site/top-anime?page=${p}`),
      ...[1, 2, 3].map((p) => `https://anikotoapi.site/popular-anime?page=${p}`),
    ];
    const pages = await Promise.allSettled(
      endpoints.map((url) =>
        fetch(url).then((r) => (r.ok ? r.json() : null))
      )
    );
    pages.forEach((result) => {
      if (result.status !== "fulfilled" || !result.value) return;
      const list = Array.isArray(result.value?.data)
        ? result.value.data
        : Array.isArray(result.value)
        ? result.value
        : [];
      list.forEach((item) => {
        const slug = buildSlugId(item);
        if (slug) animeSlugs.add(slug);
      });
    });
  } catch {
    // fallback to static routes only
  }

  const urls = [
    ...STATIC_PATHS.map(
      (entry) => `  <url>
    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    ),
    ...Array.from(animeSlugs).flatMap((slug) => [
      `  <url>
    <loc>${escapeXml(`${baseUrl}/detail/${slug}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>`,
      `  <url>
    <loc>${escapeXml(`${baseUrl}/watch/${slug}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>`,
    ]),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.end(xml);
}
