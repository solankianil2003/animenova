import { load } from "cheerio";

const CACHE_TTL_MS = 1000 * 60 * 30;
const hindiCache = new Map();

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const ROMAN_SEASON_MAP = {
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
};

function parseTitleAndSeason(rawTitle = "") {
  let title = String(rawTitle || "").trim();
  let season = 1;

  const seasonMatch =
    title.match(/\bseason\s*(\d+)\b/i) ||
    title.match(/\b(\d+)(?:st|nd|rd|th)\s*season\b/i) ||
    title.match(/\bpart\s*(\d+)\b/i);

  if (seasonMatch) {
    season = Math.max(1, parseInt(seasonMatch[1], 10) || 1);
    title = title
      .replace(/\bseason\s*\d+\b/gi, "")
      .replace(/\b\d+(?:st|nd|rd|th)\s*season\b/gi, "")
      .replace(/\bpart\s*(\d+)\b/gi, "")
      .replace(/[:\-–\s]+$/g, "")
      .trim();
  } else {
    const romanMatch = title.match(/\s+(II|III|IV|V|VI)\s*$/);
    if (romanMatch) {
      season = ROMAN_SEASON_MAP[romanMatch[1]] || 1;
      title = title
        .replace(/\s+(II|III|IV|V|VI)\s*$/, "")
        .replace(/[:\-–\s]+$/g, "")
        .trim();
    }
  }

  return { baseTitle: title, season };
}

async function fetchHtml(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function extractServersFromEpisodeHtml(html) {
  if (!html) return [];
  const servers = [];

  const ravokMatch = html.match(/https:\/\/ravok\.buzz\/video\/[a-zA-Z0-9]+/);
  if (ravokMatch) {
    servers.push({
      label: "Hindi-1",
      provider: "MyStream (Hindi)",
      url: ravokMatch[0],
    });
  }

  const abyssWrapperMatch = html.match(
    /https:\/\/animesalt\.at\/player\/abyss\/[a-zA-Z0-9_=+-]+/
  );
  if (abyssWrapperMatch) {
    const abyssHtml = await fetchHtml(abyssWrapperMatch[0], 4500);
    const abyssPlayerMatch = abyssHtml?.match(
      /https:\/\/player\.abyssplayer\.com\/[a-zA-Z0-9_-]+/
    );
    if (abyssPlayerMatch) {
      servers.push({
        label: "Hindi-2",
        provider: "Abyss (Hindi)",
        url: abyssPlayerMatch[0],
      });
    }
  }

  return servers;
}

async function findSeriesSlugOnAnimeSalt(baseTitle) {
  const searchUrl = `https://animesalt.at/?s=${encodeURIComponent(baseTitle)}`;
  const searchHtml = await fetchHtml(searchUrl, 6000);
  if (!searchHtml) return null;

  const $ = load(searchHtml);
  const targetNorm = slugify(baseTitle);
  let bestSlug = null;
  let bestScore = -1;

  $('a[href*="/series/"]').each((_, el) => {
    const href = $(el).attr("href") || "";
    const match = href.match(/\/series\/([^/]+)\/?/);
    if (!match) return;
    const slug = match[1];
    const linkTitle = slugify($(el).text() || slug);
    let score = 0;
    if (slug === targetNorm || linkTitle === targetNorm) score = 100;
    else if (slug.startsWith(targetNorm) || linkTitle.startsWith(targetNorm))
      score = 70;
    else if (slug.includes(targetNorm) || linkTitle.includes(targetNorm))
      score = 40;
    if (score > bestScore) {
      bestScore = score;
      bestSlug = slug;
    }
  });

  return bestScore >= 40 ? bestSlug : null;
}

async function findEpisodeUrlOnSeriesPage(seriesSlug, season, epNum) {
  const seriesHtml = await fetchHtml(
    `https://animesalt.at/series/${seriesSlug}/`,
    6000
  );
  if (!seriesHtml) return null;

  const $ = load(seriesHtml);
  const exactSuffix = `-${season}x${epNum}`;
  const slugHasOwnSeason =
    seriesSlug.endsWith(`-season-${season}`) ||
    seriesSlug.endsWith(`-${season}`);
  const s1Suffix = `-1x${epNum}`;

  let exactMatch = null;
  let splitSeasonMatch = null;

  $('a[href*="/episode/"]').each((_, el) => {
    const href = ($(el).attr("href") || "").trim();
    if (!href) return;
    const cleanHref = href.replace(/\/+$/, "");
    if (cleanHref.endsWith(exactSuffix)) {
      exactMatch = href;
    } else if (
      slugHasOwnSeason &&
      !splitSeasonMatch &&
      cleanHref.endsWith(s1Suffix)
    ) {
      splitSeasonMatch = href;
    }
  });

  return exactMatch || splitSeasonMatch;
}

export async function handleHindiStreamRequest(req, res) {
  res.setHeader("Content-Type", "application/json");
  const urlObj = new URL(req.url || "/", "http://localhost");
  const rawTitle = (urlObj.searchParams.get("title") || "").trim();
  const epNum = parseInt(urlObj.searchParams.get("ep") || "1", 10) || 1;

  if (!rawTitle) {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, servers: [] }));
    return;
  }

  const cacheKey = `${rawTitle.toLowerCase()}::${epNum}`;
  const cached = hindiCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, servers: cached.servers, cached: true }));
    return;
  }

  const { baseTitle, season } = parseTitleAndSeason(rawTitle);
  const shortTitle = baseTitle.includes(":")
    ? baseTitle.split(":")[0].trim()
    : "";
  const candidateTitles = [baseTitle];
  if (shortTitle && shortTitle.length >= 4 && shortTitle !== baseTitle) {
    candidateTitles.push(shortTitle);
  }

  let servers = [];
  // 1. Fast path: try direct <slug>-<season>x<ep> and private-<slug>-<season>x<ep>
  for (const titleVariant of candidateTitles) {
    const directSlug = slugify(titleVariant);
    if (!directSlug) continue;
    const [stdHtml, privHtml] = await Promise.all([
      fetchHtml(`https://animesalt.at/episode/${directSlug}-${season}x${epNum}/`),
      fetchHtml(
        `https://animesalt.at/episode/private-${directSlug}-${season}x${epNum}/`
      ),
    ]);
    servers = await extractServersFromEpisodeHtml(stdHtml || privHtml);
    if (servers.length > 0) break;
  }

  // 2. Search fallback: find series page and read exact episode href
  if (servers.length === 0) {
    for (const titleVariant of candidateTitles) {
      if (!titleVariant) continue;
      const foundSlug = await findSeriesSlugOnAnimeSalt(titleVariant);
      if (foundSlug) {
        const exactEpUrl = await findEpisodeUrlOnSeriesPage(
          foundSlug,
          season,
          epNum
        );
        if (exactEpUrl) {
          const epHtml = await fetchHtml(exactEpUrl);
          servers = await extractServersFromEpisodeHtml(epHtml);
          if (servers.length > 0) break;
        }
      }
    }
  }

  hindiCache.set(cacheKey, { servers, ts: Date.now() });
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true, servers }));
}
