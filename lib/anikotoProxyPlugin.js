import { load } from "cheerio";

function extractCardItem($, el) {
  const $el = $(el);
  const id = $el.find(".ani.poster.tip").attr("data-tip")?.trim();
  const title = $el.find(".name.d-title").first().text().trim();
  if (!id || !title) return null;

  const japaneseTitle =
    $el.find(".name.d-title").first().attr("data-jp")?.trim() || title;
  const poster = $el.find("img").first().attr("src")?.trim() || "";
  const subRaw = parseInt($el.find(".ep-status.sub span").text().trim(), 10);
  const dubRaw = parseInt($el.find(".ep-status.dub span").text().trim(), 10);
  const showType = $el.find(".meta .right").first().text().trim() || "TV";
  const score = $el.find(".m-item.rated span").first().text().trim() || "";
  const genres = $el
    .find(".info .genre a")
    .map((__, g) => $(g).text().trim())
    .get()
    .filter(Boolean);

  return {
    id,
    title,
    japanese_title: japaneseTitle,
    poster,
    sub: Number.isFinite(subRaw) && subRaw > 0 ? subRaw : null,
    dub: Number.isFinite(dubRaw) && dubRaw > 0 ? dubRaw : null,
    showType,
    score,
    genres,
  };
}

function parseAnikotoListHtml(html) {
  const $ = load(html);
  const items = [];

  $(".item").each((_, el) => {
    const item = extractCardItem($, el);
    if (item) items.push(item);
  });

  let totalPages = 1;
  $(".pagination a, .pagination span").each((_, el) => {
    const href = $(el).attr("href") || "";
    const hrefMatch = href.match(/[?&]page=(\d+)/);
    const textNum = parseInt($(el).text().trim(), 10);
    const candidate = hrefMatch ? parseInt(hrefMatch[1], 10) : textNum;
    if (Number.isFinite(candidate) && candidate > totalPages) {
      totalPages = candidate;
    }
  });

  return { data: items, totalPages };
}

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
};

let homeCache = null;
const HOME_CACHE_TTL = 10 * 60 * 1000;

async function resolveIdByTitle(title, knownMap) {
  const key = title.toLowerCase();
  if (knownMap.has(key)) return knownMap.get(key);
  try {
    const res = await fetch(
      `https://anikoto.cz/filter?keyword=${encodeURIComponent(title)}`,
      { headers: HEADERS }
    );
    if (!res.ok) return null;
    const $ = load(await res.text());
    let matchedId = null;
    $(".item").each((_, el) => {
      if (matchedId) return;
      const itemTitle = $(el).find(".name.d-title").first().text().trim();
      const itemId = $(el).find(".ani.poster.tip").attr("data-tip")?.trim();
      if (itemId && itemTitle.toLowerCase() === key) {
        matchedId = itemId;
      }
    });
    if (!matchedId) {
      matchedId = $(".item .ani.poster.tip").first().attr("data-tip")?.trim() || null;
    }
    return matchedId;
  } catch {
    return null;
  }
}

async function parseAnikotoHomeHtml(html) {
  const $ = load(html);
  const sectionMap = {};
  const knownIds = new Map();

  $("section").each((_, sec) => {
    const heading = $(sec)
      .find("h2, .cat-heading, .title")
      .first()
      .text()
      .trim();
    if (!heading) return;

    if (heading === "Top anime") {
      const parseTab = (cls) => {
        const list = [];
        $(sec)
          .find(`.tab-content.${cls} .item`)
          .each((__, el) => {
            const item = extractCardItem($, el);
            if (item) {
              knownIds.set(item.title.toLowerCase(), item.id);
              list.push(item);
            }
          });
        return list;
      };
      sectionMap.topten = {
        today: parseTab("day"),
        week: parseTab("week"),
        month: parseTab("month"),
      };
      return;
    }

    const list = [];
    $(sec)
      .find(".item")
      .each((__, el) => {
        const item = extractCardItem($, el);
        if (item) {
          knownIds.set(item.title.toLowerCase(), item.id);
          list.push(item);
        }
      });
    sectionMap[heading] = list;
  });

  const rawSpotlights = [];
  $(".swiper-slide").each((_, el) => {
    const $s = $(el);
    const title = $s.find(".ak-title").text().trim();
    if (!title) return;
    const japanese_title = $s.find(".ak-title").attr("data-jp")?.trim() || title;
    const poster = $s.find(".cover img").attr("src")?.trim() || "";
    const description = $s.find(".ak-desc").text().trim() || "";
    const details = $s
      .find(".ak-detail .it")
      .map((__, d) => $(d).text().trim())
      .get();
    rawSpotlights.push({
      title,
      japanese_title,
      poster,
      description,
      showType: details[0] || "TV",
      releaseDate: details[1] || "",
      score: details[2] || "",
      duration: details[3] || "",
    });
  });

  const spotlights = (
    await Promise.all(
      rawSpotlights.map(async (sp) => {
        const resolvedId = await resolveIdByTitle(sp.title, knownIds);
        if (!resolvedId) return null;
        return { ...sp, id: resolvedId };
      })
    )
  ).filter(Boolean);

  return {
    spotlights,
    latest_episode: sectionMap["Latest Episode"] || [],
    top_upcoming: sectionMap["Upcoming Anime"] || [],
    new_release: sectionMap["New Release"] || [],
    recently_added: sectionMap["New Added"] || [],
    latest_completed: sectionMap["Just Completed"] || [],
    topten: sectionMap.topten || { today: [], week: [], month: [] },
  };
}

/**
 * Shared middleware/handler that fetches Anikoto listing pages server-side and
 * returns only clean anime metadata JSON (zero third-party scripts or ads).
 */
export async function handleAnikotoWebRequest(req, res) {
        try {
          if ((req.url || "/").split("?")[0] === "/schedule") {
            const urlObj = new URL(req.url || "/", "http://localhost");
            const dateStr = urlObj.searchParams.get("date");
            const tz = urlObj.searchParams.get("tz") || "5.5";
            let timeParam = urlObj.searchParams.get("time") || "";
            if (!timeParam && dateStr) {
              const ms = new Date(`${dateStr}T00:00:00`).getTime();
              if (!Number.isNaN(ms)) {
                timeParam = String(Math.floor(ms / 1000));
              }
            }
            const target = `https://anikoto.cz/ajax/schedule/page/date?tz=${encodeURIComponent(
              tz
            )}${timeParam ? `&time=${encodeURIComponent(timeParam)}` : ""}`;
            const upstream = await fetch(target, {
              headers: {
                ...HEADERS,
                "X-Requested-With": "XMLHttpRequest",
                Referer: "https://anikoto.cz/schedule",
              },
            });
            if (!upstream.ok) {
              res.statusCode = upstream.status;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: false, data: [] }));
              return;
            }
            const json = await upstream.json();
            const $ = load(json?.result || "");
            const items = [];
            $(".sc-tl .sc-grp").each((_, grpEl) => {
              const $grp = $(grpEl);
              const airingTimestamp = Number($grp.attr("data-airing")) || 0;
              const rawTime = $grp.find(".sc-time").first().text().trim();
              const timeMatch = rawTime.match(/(\d{1,2}:\d{2})\s*(AM|PM)/i);
              const time12 = timeMatch ? timeMatch[1] : rawTime;
              const ampm = timeMatch ? timeMatch[2].toUpperCase() : "";

              let time24 = rawTime;
              if (timeMatch) {
                const [hStr, mStr] = timeMatch[1].split(":");
                let h = parseInt(hStr, 10) || 0;
                if (ampm === "PM" && h < 12) h += 12;
                if (ampm === "AM" && h === 12) h = 0;
                time24 = `${String(h).padStart(2, "0")}:${mStr}`;
              }

              $grp.find(".sc-cards .sc-card").each((__, cardEl) => {
                const $card = $(cardEl);
                const id = $card.attr("data-tip")?.trim();
                const title = $card.find(".sc-name").text().trim();
                const japanese_title =
                  $card.find(".sc-name").attr("data-jp")?.trim() || title;
                if (!id || !title) return;

                const epText = $card.find(".sc-ep").text().trim();
                const epMatch = epText.match(/(\d+)/);
                const poster =
                  $card.find("img").attr("data-src")?.trim() ||
                  $card.find("img").attr("src")?.trim() ||
                  "";
                const description = $card.find(".sc-des").text().trim();
                const genres = $card
                  .find(".sc-gen span")
                  .map((___, g) => $(g).text().trim())
                  .get()
                  .filter(Boolean);
                const hasSub =
                  $card.find(".sc-tg.sub").length > 0 ||
                  $card.attr("data-type") === "sub";
                const hasDub =
                  $card.find(".sc-tg.dub").length > 0 ||
                  $card.attr("data-type") === "dub";

                items.push({
                  id,
                  title,
                  japanese_title,
                  poster,
                  description,
                  genres,
                  hasSub,
                  hasDub,
                  time: time24,
                  time12,
                  ampm,
                  airingTimestamp,
                  episode_no: epMatch ? Number(epMatch[1]) : 1,
                });
              });
            });

            if (items.length === 0) {
              $(".body .items .item").each((_, el) => {
                const $el = $(el);
                const id = $el.find(".time").attr("data-tip")?.trim();
                const time = $el.find(".time").text().trim();
                const epText = $el.find(".ep span").text().trim();
                const epMatch = epText.match(/(\d+)/);
                const title = $el.find(".title").text().trim();
                const japanese_title =
                  $el.find(".title").attr("data-jp")?.trim() || title;
                if (!id || !title) return;
                items.push({
                  id,
                  title,
                  japanese_title,
                  time,
                  episode_no: epMatch ? Number(epMatch[1]) : 1,
                });
              });
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, data: items }));
            return;
          }

          if ((req.url || "/").split("?")[0] === "/home") {
            if (homeCache && Date.now() - homeCache.timestamp < HOME_CACHE_TTL) {
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: true, ...homeCache.data }));
              return;
            }
            const upstream = await fetch("https://anikoto.cz/home", {
              headers: HEADERS,
            });
            if (!upstream.ok) {
              res.statusCode = upstream.status;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: false }));
              return;
            }
            const parsedHome = await parseAnikotoHomeHtml(await upstream.text());
            homeCache = { data: parsedHome, timestamp: Date.now() };
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, ...parsedHome }));
            return;
          }

          const targetUrl = `https://anikoto.cz${req.url || "/"}`;
          const upstream = await fetch(targetUrl, { headers: HEADERS });

          if (!upstream.ok) {
            res.statusCode = upstream.status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: false, data: [], totalPages: 1 }));
            return;
          }

          const html = await upstream.text();
          const parsed = parseAnikotoListHtml(html);

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: true, ...parsed }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              ok: false,
              error: err.message,
              data: [],
              totalPages: 1,
            })
          );
        }
}

export function anikotoWebProxyPlugin() {
  return {
    name: "anikoto-web-proxy",
    configureServer(server) {
      server.middlewares.use("/anikoto-web", handleAnikotoWebRequest);
    },
  };
}
