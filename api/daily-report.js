function getIstDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getRedisConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redisPipeline(commands) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });
  if (!res.ok) return null;
  return res.json();
}

function parseHgetall(arr) {
  if (!Array.isArray(arr)) return {};
  const obj = {};
  for (let i = 0; i < arr.length; i += 2) {
    obj[arr[i]] = Number(arr[i + 1]) || 0;
  }
  return obj;
}

function countryCodeToFlag(code) {
  if (!code || code.length !== 2 || code === "LOCAL") return "🌐";
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🌐";
  return String.fromCodePoint(
    127397 + upper.charCodeAt(0),
    127397 + upper.charCodeAt(1)
  );
}

function getCountryName(code) {
  if (!code || code === "LOCAL" || code === "UNKNOWN") return "Local / Unknown";
  try {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    return names.of(code.toUpperCase()) || code;
  } catch {
    return code;
  }
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url || "/", "http://localhost");
  const secret = process.env.REPORT_SECRET || "";
  const cronSecret = process.env.CRON_SECRET || "";
  const authHeader = req.headers.authorization || "";
  const queryKey = urlObj.searchParams.get("key") || "";
  const isVercelCron = req.headers["x-vercel-cron"] === "1";

  const isAuthorized =
    isVercelCron ||
    (cronSecret && authHeader === `Bearer ${cronSecret}`) ||
    !secret ||
    queryKey === secret;

  if (!isAuthorized) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: "Unauthorized" }));
    return;
  }

  const targetDate = urlObj.searchParams.get("date") || getIstDateString();
  const cfg = getRedisConfig();

  let uniqueVisitors = 0;
  let pageViews = 0;
  let countries = {};
  let pages = {};

  if (cfg) {
    const results = await redisPipeline([
      ["SCARD", `animenova:uv:${targetDate}`],
      ["GET", `animenova:pv:${targetDate}`],
      ["HGETALL", `animenova:country:${targetDate}`],
      ["HGETALL", `animenova:pages:${targetDate}`],
    ]);

    if (Array.isArray(results)) {
      uniqueVisitors = Number(results[0]?.result) || 0;
      pageViews = Number(results[1]?.result) || 0;
      countries = parseHgetall(results[2]?.result);
      pages = parseHgetall(results[3]?.result);
    }
  }

  const sortedCountries = Object.entries(countries)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const sortedPages = Object.entries(pages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const countryLines =
    sortedCountries.length > 0
      ? sortedCountries
          .map(([code, count]) => {
            const pct =
              uniqueVisitors > 0
                ? Math.round((count / uniqueVisitors) * 100)
                : 0;
            return `${countryCodeToFlag(code)} <b>${escapeHtml(
              getCountryName(code)
            )}</b> (${escapeHtml(code)}): <b>${count}</b> (${pct}%)`;
          })
          .join("\n")
      : "• No country data recorded yet";

  const pageLines =
    sortedPages.length > 0
      ? sortedPages
          .map(
            ([path, views], i) =>
              `${i + 1}. <code>${escapeHtml(path)}</code> — <b>${views}</b> views`
          )
          .join("\n")
      : "• No page views recorded yet";

  const message = [
    `📊 <b>Animenova Daily Traffic Report</b>`,
    `📅 Date (IST): <b>${escapeHtml(targetDate)}</b>`,
    `🌐 Domain: <b>animenova.buzz</b>`,
    ``,
    `👤 Unique Visitors: <b>${uniqueVisitors}</b>`,
    `👁️ Total Page Views: <b>${pageViews}</b>`,
    ``,
    `🌍 <b>Visitors by Country:</b>`,
    countryLines,
    ``,
    `🔥 <b>Top Pages:</b>`,
    pageLines,
  ].join("\n");

  const botToken = process.env.TELEGRAM_BOT_TOKEN || "";
  const chatId = process.env.TELEGRAM_CHAT_ID || "";
  let telegramSent = false;
  let telegramError = null;

  if (botToken && chatId) {
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
        }
      );
      const tgJson = await tgRes.json();
      telegramSent = Boolean(tgJson?.ok);
      if (!telegramSent) {
        telegramError = tgJson?.description || "Telegram API error";
      }
    } catch (err) {
      telegramError = err?.message || "Failed to reach Telegram";
    }
  } else {
    telegramError =
      "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not configured in env";
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify({
      ok: true,
      date: targetDate,
      redisConfigured: Boolean(cfg),
      uniqueVisitors,
      pageViews,
      countries: sortedCountries,
      topPages: sortedPages,
      telegramSent,
      telegramError,
    })
  );
}
