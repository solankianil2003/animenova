const tvSessions = new Map();
const SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function cleanupExpired() {
  const now = Date.now();
  for (const [code, session] of tvSessions.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      tvSessions.delete(code);
    }
  }
}

function generateUniqueCode() {
  let code;
  do {
    code = String(Math.floor(100000 + Math.random() * 900000));
  } while (tvSessions.has(code));
  return code;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

/**
 * Shared handler for Vite dev middleware and Vercel serverless function (/tv-cast-api/*).
 */
export async function handleTvCastRequest(req, res) {
  cleanupExpired();

  const urlObj = new URL(req.url || "/", "http://localhost");
  const pathname = urlObj.pathname;

  try {
    if (req.method === "POST" && pathname === "/create") {
      const body = await readJsonBody(req);
      const code = generateUniqueCode();
      const session = {
        code,
        animeId: body.animeId || "",
        slugId: body.slugId || "",
        title: body.title || "Anime",
        japanese_title: body.japanese_title || "",
        poster: body.poster || "",
        episodeId: body.episodeId || "",
        episodeNum: body.episodeNum || 1,
        serverType: body.serverType || "sub",
        serverName: body.serverName || "HD-1",
        action: "play",
        seekOffset: 0,
        commandSeq: 1,
        connected: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      tvSessions.set(code, session);
      sendJson(res, 200, { ok: true, session });
      return;
    }

    if (req.method === "GET" && pathname === "/session") {
      const code = String(urlObj.searchParams.get("code") || "").trim();
      const isTv = urlObj.searchParams.get("tv") === "1";
      const session = tvSessions.get(code);

      if (!session) {
        sendJson(res, 404, { ok: false, error: "Invalid or expired TV code" });
        return;
      }

      if (isTv && !session.connected) {
        session.connected = true;
        session.updatedAt = Date.now();
      }

      sendJson(res, 200, { ok: true, session });
      return;
    }

    if (req.method === "POST" && pathname === "/control") {
      const body = await readJsonBody(req);
      const code = String(body.code || "").trim();
      const session = tvSessions.get(code);

      if (!session) {
        sendJson(res, 404, { ok: false, error: "Session not found" });
        return;
      }

      const fields = [
        "episodeId",
        "episodeNum",
        "serverType",
        "serverName",
        "action",
        "seekOffset",
      ];
      fields.forEach((key) => {
        if (body[key] !== undefined) {
          session[key] = body[key];
        }
      });
      session.commandSeq = (session.commandSeq || 1) + 1;
      session.updatedAt = Date.now();

      sendJson(res, 200, { ok: true, session });
      return;
    }

    if (req.method === "POST" && pathname === "/disconnect") {
      const body = await readJsonBody(req);
      const code = String(body.code || "").trim();
      const session = tvSessions.get(code);
      if (session) {
        session.action = "stop";
        session.commandSeq = (session.commandSeq || 1) + 1;
        session.updatedAt = Date.now();
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 404, { ok: false, error: "Unknown TV Cast endpoint" });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
}

export function tvCastPlugin() {
  return {
    name: "tv-cast-server",
    configureServer(server) {
      server.middlewares.use("/tv-cast-api", handleTvCastRequest);
    },
  };
}
