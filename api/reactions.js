const memoryReactions = new Map();
const ALLOWED = ["fire", "emotional", "mindblown", "funny", "mustwatch"];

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

function emptyCounts() {
  return {
    fire: 0,
    emotional: 0,
    mindblown: 0,
    funny: 0,
    mustwatch: 0,
  };
}

function parseHgetall(arr) {
  const counts = emptyCounts();
  if (!Array.isArray(arr)) return counts;
  for (let i = 0; i < arr.length; i += 2) {
    const k = arr[i];
    if (ALLOWED.includes(k)) {
      counts[k] = Math.max(0, Number(arr[i + 1]) || 0);
    }
  }
  return counts;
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
      if (raw.length > 4096) raw = raw.slice(0, 4096);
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
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const cfg = getRedisConfig();

  if (req.method === "GET") {
    const urlObj = new URL(req.url || "/", "http://localhost");
    const key = String(urlObj.searchParams.get("key") || "")
      .replace(/[^a-zA-Z0-9:_-]/g, "")
      .slice(0, 120);

    if (!key) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: "Missing key" }));
      return;
    }

    if (cfg) {
      const result = await redisPipeline([["HGETALL", `animenova:rx:${key}`]]);
      const counts = parseHgetall(result?.[0]?.result);
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, counts }));
      return;
    }

    res.statusCode = 200;
    res.end(
      JSON.stringify({
        ok: true,
        counts: memoryReactions.get(key) || emptyCounts(),
      })
    );
    return;
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const key = String(body?.key || "")
      .replace(/[^a-zA-Z0-9:_-]/g, "")
      .slice(0, 120);
    const reaction = ALLOWED.includes(body?.reaction) ? body.reaction : "";
    const prevReaction = ALLOWED.includes(body?.prevReaction)
      ? body.prevReaction
      : "";

    if (!key) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: "Missing key" }));
      return;
    }

    if (cfg) {
      const redisKey = `animenova:rx:${key}`;
      const cmds = [];
      if (prevReaction && prevReaction !== reaction) {
        cmds.push(["HINCRBY", redisKey, prevReaction, -1]);
      }
      if (reaction && reaction !== prevReaction) {
        cmds.push(["HINCRBY", redisKey, reaction, 1]);
      }
      cmds.push(["HGETALL", redisKey]);
      const result = await redisPipeline(cmds);
      const rawCounts = result?.[result.length - 1]?.result;
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, counts: parseHgetall(rawCounts) }));
      return;
    }

    const current = { ...(memoryReactions.get(key) || emptyCounts()) };
    if (prevReaction && prevReaction !== reaction) {
      current[prevReaction] = Math.max(0, (current[prevReaction] || 0) - 1);
    }
    if (reaction && reaction !== prevReaction) {
      current[reaction] = (current[reaction] || 0) + 1;
    }
    memoryReactions.set(key, current);
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, counts: current }));
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
}
