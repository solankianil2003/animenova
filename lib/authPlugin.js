import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

function loadDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const empty = { users: [], sessions: {}, watchlists: {}, ratings: {} };
      fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2), "utf-8");
      return empty;
    }
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || [],
      sessions: parsed.sessions || {},
      watchlists: parsed.watchlists || {},
      ratings: parsed.ratings || {},
      continueWatching: parsed.continueWatching || {},
      notifications: parsed.notifications || {},
    };
  } catch {
    return {
      users: [],
      sessions: {},
      watchlists: {},
      ratings: {},
      continueWatching: {},
      notifications: {},
    };
  }
}

function saveDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return (
    derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf)
  );
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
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

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    bio: user.bio || "",
    avatar: user.avatar || "",
    malUsername: user.malUsername || "",
    anilistUsername: user.anilistUsername || "",
    settings: user.settings || {},
    createdAt: user.createdAt,
  };
}

function getAuthenticatedUser(req, db) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return null;
  const userId = db.sessions[token];
  if (!userId) return null;
  const user = db.users.find((u) => u.id === userId);
  return user ? { user, token } : null;
}

/**
 * Vite dev plugin providing persistent file-backed user authentication,
 * sessions, watchlists, and ratings under /auth-api/*.
 */
export function authPlugin() {
  return {
    name: "animenova-auth-server",
    configureServer(server) {
      server.middlewares.use("/auth-api", async (req, res) => {
        const urlObj = new URL(req.url || "/", "http://localhost");
        const pathname = urlObj.pathname;
        const db = loadDb();

        try {
          if (req.method === "POST" && pathname === "/register") {
            const body = await readJsonBody(req);
            const username = String(body.username || "").trim();
            const email = String(body.email || "").trim().toLowerCase();
            const password = String(body.password || "");

            if (username.length < 2 || username.length > 24) {
              return sendJson(res, 400, {
                ok: false,
                error: "Username must be 2–24 characters.",
              });
            }
            if (!email || !email.includes("@")) {
              return sendJson(res, 400, {
                ok: false,
                error: "Please enter a valid email address.",
              });
            }
            if (password.length < 6) {
              return sendJson(res, 400, {
                ok: false,
                error: "Password must be at least 6 characters.",
              });
            }

            const exists = db.users.find(
              (u) =>
                u.email === email ||
                u.username.toLowerCase() === username.toLowerCase()
            );
            if (exists) {
              return sendJson(res, 409, {
                ok: false,
                error: "Username or email is already registered.",
              });
            }

            const user = {
              id: crypto.randomUUID(),
              username,
              email,
              avatar: String(body.avatar || "").trim(),
              passwordHash: hashPassword(password),
              createdAt: Date.now(),
            };
            const token = crypto.randomBytes(32).toString("hex");
            db.users.push(user);
            db.sessions[token] = user.id;
            db.watchlists[user.id] = [];
            db.ratings[user.id] = {};
            db.continueWatching[user.id] = [];
            db.notifications[user.id] = [
              {
                id: `welcome-${Date.now()}`,
                title: "Welcome to Animenova!",
                message:
                  "Add anime to your Watchlist to track episodes and rate your favorites.",
                read: false,
                time: Date.now(),
              },
            ];
            saveDb(db);

            return sendJson(res, 201, {
              ok: true,
              token,
              user: sanitizeUser(user),
              watchlist: [],
              ratings: {},
              continueWatching: [],
              notifications: db.notifications[user.id],
            });
          }

          if (req.method === "POST" && pathname === "/login") {
            const body = await readJsonBody(req);
            const identifier = String(
              body.identifier || body.email || ""
            )
              .trim()
              .toLowerCase();
            const password = String(body.password || "");

            const user = db.users.find(
              (u) =>
                u.email === identifier ||
                u.username.toLowerCase() === identifier
            );
            if (!user || !verifyPassword(password, user.passwordHash)) {
              return sendJson(res, 401, {
                ok: false,
                error: "Invalid username/email or password.",
              });
            }

            const token = crypto.randomBytes(32).toString("hex");
            db.sessions[token] = user.id;
            saveDb(db);

            return sendJson(res, 200, {
              ok: true,
              token,
              user: sanitizeUser(user),
              watchlist: db.watchlists[user.id] || [],
              ratings: db.ratings[user.id] || {},
              continueWatching: db.continueWatching[user.id] || [],
              notifications: db.notifications[user.id] || [],
            });
          }

          if (req.method === "GET" && pathname === "/me") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            return sendJson(res, 200, {
              ok: true,
              user: sanitizeUser(session.user),
              watchlist: db.watchlists[session.user.id] || [],
              ratings: db.ratings[session.user.id] || {},
              continueWatching: db.continueWatching[session.user.id] || [],
              notifications: db.notifications[session.user.id] || [],
            });
          }

          if (req.method === "POST" && pathname === "/logout") {
            const session = getAuthenticatedUser(req, db);
            if (session) {
              delete db.sessions[session.token];
              saveDb(db);
            }
            return sendJson(res, 200, { ok: true });
          }

          if (req.method === "POST" && pathname === "/watchlist") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            const body = await readJsonBody(req);
            const { anime, listStatus } = body;
            if (!anime?.id) {
              return sendJson(res, 400, {
                ok: false,
                error: "Anime payload required.",
              });
            }

            const current = (db.watchlists[session.user.id] || []).filter(
              (item) => String(item.id) !== String(anime.id)
            );
            if (listStatus) {
              current.unshift({
                id: anime.id,
                data_id: anime.data_id || anime.id,
                title: anime.title,
                japanese_title: anime.japanese_title || anime.title,
                poster: anime.poster,
                tvInfo: anime.tvInfo || anime.animeInfo?.tvInfo || {},
                listStatus,
                updatedAt: Date.now(),
              });
            }
            db.watchlists[session.user.id] = current;
            saveDb(db);
            return sendJson(res, 200, { ok: true, watchlist: current });
          }

          if (req.method === "POST" && pathname === "/rating") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            const body = await readJsonBody(req);
            const animeId = String(body.animeId || "");
            const score = body.score ? Number(body.score) : null;
            if (!animeId) {
              return sendJson(res, 400, {
                ok: false,
                error: "animeId required.",
              });
            }

            const userRatings = db.ratings[session.user.id] || {};
            if (score && score >= 1 && score <= 10) {
              userRatings[animeId] = score;
            } else {
              delete userRatings[animeId];
            }
            db.ratings[session.user.id] = userRatings;
            saveDb(db);
            return sendJson(res, 200, { ok: true, ratings: userRatings });
          }

          if (req.method === "POST" && pathname === "/profile") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            const body = await readJsonBody(req);
            const userIdx = db.users.findIndex((u) => u.id === session.user.id);
            if (userIdx === -1) {
              return sendJson(res, 404, { ok: false, error: "User not found" });
            }

            const targetUser = db.users[userIdx];
            if (body.username !== undefined) {
              const nextUsername = String(body.username).trim();
              if (nextUsername.length < 2 || nextUsername.length > 24) {
                return sendJson(res, 400, {
                  ok: false,
                  error: "Username must be 2–24 characters.",
                });
              }
              const taken = db.users.find(
                (u) =>
                  u.id !== targetUser.id &&
                  u.username.toLowerCase() === nextUsername.toLowerCase()
              );
              if (taken) {
                return sendJson(res, 409, {
                  ok: false,
                  error: "That username is already taken.",
                });
              }
              targetUser.username = nextUsername;
            }

            if (body.bio !== undefined) {
              targetUser.bio = String(body.bio).trim().slice(0, 200);
            }
            if (body.avatar !== undefined) {
              targetUser.avatar = String(body.avatar).trim().slice(0, 300);
            }
            if (body.malUsername !== undefined) {
              targetUser.malUsername = String(body.malUsername)
                .trim()
                .slice(0, 60);
            }
            if (body.anilistUsername !== undefined) {
              targetUser.anilistUsername = String(body.anilistUsername)
                .trim()
                .slice(0, 60);
            }
            if (body.settings && typeof body.settings === "object") {
              targetUser.settings = {
                ...(targetUser.settings || {}),
                ...body.settings,
              };
            }

            if (body.newPassword) {
              const newPass = String(body.newPassword);
              if (newPass.length < 6) {
                return sendJson(res, 400, {
                  ok: false,
                  error: "New password must be at least 6 characters.",
                });
              }
              if (
                !body.currentPassword ||
                !verifyPassword(String(body.currentPassword), targetUser.passwordHash)
              ) {
                return sendJson(res, 400, {
                  ok: false,
                  error: "Current password is incorrect.",
                });
              }
              targetUser.passwordHash = hashPassword(newPass);
            }

            db.users[userIdx] = targetUser;
            saveDb(db);
            return sendJson(res, 200, {
              ok: true,
              user: sanitizeUser(targetUser),
            });
          }

          if (req.method === "POST" && pathname === "/notifications/read") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            const list = (db.notifications[session.user.id] || []).map((n) => ({
              ...n,
              read: true,
            }));
            db.notifications[session.user.id] = list;
            saveDb(db);
            return sendJson(res, 200, { ok: true, notifications: list });
          }

          if (req.method === "POST" && pathname === "/watchlist/import") {
            const session = getAuthenticatedUser(req, db);
            if (!session) {
              return sendJson(res, 401, { ok: false, error: "Unauthorized" });
            }
            const body = await readJsonBody(req);
            const entries = Array.isArray(body.items) ? body.items : [];
            const current = db.watchlists[session.user.id] || [];
            const existingIds = new Set(current.map((i) => String(i.id)));
            entries.forEach((item) => {
              if (item?.id && item?.title && !existingIds.has(String(item.id))) {
                current.push({
                  id: String(item.id),
                  data_id: String(item.data_id || item.id),
                  title: item.title,
                  japanese_title: item.japanese_title || item.title,
                  poster: item.poster || "",
                  tvInfo: item.tvInfo || {},
                  listStatus: item.listStatus || "plan_to_watch",
                  updatedAt: Date.now(),
                });
                existingIds.add(String(item.id));
              }
            });
            db.watchlists[session.user.id] = current;
            saveDb(db);
            return sendJson(res, 200, { ok: true, watchlist: current });
          }

          return sendJson(res, 404, { ok: false, error: "Not found" });
        } catch (err) {
          return sendJson(res, 500, { ok: false, error: err.message });
        }
      });
    },
  };
}
