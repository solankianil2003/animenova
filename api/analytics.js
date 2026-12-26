const memoryStore = {
  uv: new Map(),
  pv: new Map(),
  countries: new Map(),
  pages: new Map(),
};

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

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 8192) raw = raw.slice(0, 8192);
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
    return;
  }

  const body = await readJsonBody(req);
  const dateStr = getIstDateString();
  const ttlSeconds = 60 * 60 * 24 * 35; // 35 days retention

  const rawIp =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  const ua = String(req.headers["user-agent"] || "").slice(0, 80);
  const visitorId = String(body?.visitorId || `${rawIp}:${ua}`).slice(0, 120);

  const country = String(
    req.headers["x-vercel-ip-country"] ||
      req.headers["cf-ipcountry"] ||
      "LOCAL"
  )
    .toUpperCase()
    .slice(0, 8);

  const rawPath = String(body?.path || "/").split("?")[0].slice(0, 120) || "/";

  const cfg = getRedisConfig();
  if (cfg) {
    try {
      const uvKey = `animenova:uv:${dateStr}`;
      const pvKey = `animenova:pv:${dateStr}`;
      const countryKey = `animenova:country:${dateStr}`;
      const pagesKey = `animenova:pages:${dateStr}`;

      const firstPass = await redisPipeline([
        ["SADD", uvKey, visitorId],
        ["INCR", pvKey],
        ["HINCRBY", pagesKey, rawPath, 1],
        ["EXPIRE", uvKey, ttlSeconds],
        ["EXPIRE", pvKey, ttlSeconds],
        ["EXPIRE", pagesKey, ttlSeconds],
      ]);

      const isNewUniqueToday =
        Array.isArray(firstPass) && firstPass[0]?.result === 1;

      if (isNewUniqueToday) {
        await redisPipeline([
          ["HINCRBY", countryKey, country, 1],
          ["EXPIRE", countryKey, ttlSeconds],
        ]);
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, storage: "redis" }));
      return;
    } catch {
      // Fallback to memory below if Redis call fails transiently
    }
  }

  // In-memory fallback (for local dev or before Redis env vars are added)
  if (!memoryStore.uv.has(dateStr)) memoryStore.uv.set(dateStr, new Set());
  const uvSet = memoryStore.uv.get(dateStr);
  const isNew = !uvSet.has(visitorId);
  uvSet.add(visitorId);

  memoryStore.pv.set(dateStr, (memoryStore.pv.get(dateStr) || 0) + 1);

  if (!memoryStore.countries.has(dateStr))
    memoryStore.countries.set(dateStr, {});
  if (isNew) {
    const cMap = memoryStore.countries.get(dateStr);
    cMap[country] = (cMap[country] || 0) + 1;
  }

  if (!memoryStore.pages.has(dateStr)) memoryStore.pages.set(dateStr, {});
  const pMap = memoryStore.pages.get(dateStr);
  pMap[rawPath] = (pMap[rawPath] || 0) + 1;

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: true, storage: "memory" }));
}
