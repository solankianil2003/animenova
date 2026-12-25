import { Server as SocketIOServer } from "socket.io";

const rooms = new Map();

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

function getElapsedSeconds(room) {
  if (room.status === "live" && room.startedAt) {
    return Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000));
  }
  return room.pausedElapsed || 0;
}

function serializeRoom(room) {
  return {
    roomId: room.roomId,
    animeId: room.animeId,
    slugId: room.slugId,
    title: room.title,
    japanese_title: room.japanese_title,
    poster: room.poster,
    score: room.score,
    showType: room.showType,
    duration: room.duration,
    totalEpisodes: room.totalEpisodes,
    episodeId: room.episodeId,
    episodeNum: room.episodeNum,
    serverType: room.serverType,
    hostName: room.hostName,
    status: room.status,
    createdAt: room.createdAt,
    startedAt: room.startedAt,
    elapsedSeconds: getElapsedSeconds(room),
    unixTimestamp: Math.floor(Date.now() / 1000),
    viewers: room.viewers.size,
  };
}

function generateRoomId() {
  let id;
  do {
    id = String(Math.floor(1000000 + Math.random() * 9000000));
  } while (rooms.has(id));
  return id;
}

/**
 * Vite dev plugin providing Watch2Gether REST endpoints (/w2g-api/*)
 * and real-time Socket.IO room sync + live chat.
 */
export function watch2getherPlugin() {
  let io = null;

  return {
    name: "watch2gether-server",
    configureServer(server) {
      if (server.httpServer && !io) {
        io = new SocketIOServer(server.httpServer, {
          path: "/w2g-socket",
          cors: { origin: "*" },
        });

        io.on("connection", (socket) => {
          let currentRoomId = null;
          let currentUser = "Guest";

          socket.on("w2g:join", ({ roomId, username }) => {
            if (!roomId || !rooms.has(roomId)) {
              socket.emit("w2g:error", { message: "Room not found" });
              return;
            }
            if (currentRoomId && rooms.has(currentRoomId)) {
              socket.leave(currentRoomId);
              rooms.get(currentRoomId).viewers.delete(socket.id);
              io.to(currentRoomId).emit("w2g:viewers", {
                viewers: rooms.get(currentRoomId).viewers.size,
              });
            }

            currentRoomId = roomId;
            currentUser = (username || "Guest").slice(0, 24);
            const room = rooms.get(roomId);
            socket.join(roomId);
            room.viewers.add(socket.id);

            socket.emit("w2g:room_state", {
              room: serializeRoom(room),
              messages: room.messages,
            });
            io.to(roomId).emit("w2g:viewers", { viewers: room.viewers.size });
          });

          socket.on("w2g:chat", ({ roomId, username, text }) => {
            const room = rooms.get(roomId);
            const cleanText = (text || "").trim().slice(0, 400);
            if (!room || !cleanText) return;

            const msg = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              user: (username || currentUser || "Guest").slice(0, 24),
              text: cleanText,
              time: Date.now(),
            };
            room.messages.push(msg);
            if (room.messages.length > 100) {
              room.messages.shift();
            }
            io.to(roomId).emit("w2g:chat_message", msg);
          });

          socket.on(
            "w2g:sync_control",
            ({ roomId, hostToken, action, episodeId, episodeNum, serverType }) => {
              const room = rooms.get(roomId);
              if (!room || room.hostToken !== hostToken) return;

              let sysText = "";
              if (action === "start" || action === "resume") {
                room.status = "live";
                room.startedAt = Date.now() - (room.pausedElapsed || 0) * 1000;
                sysText =
                  action === "start"
                    ? "Host started the stream"
                    : "Host resumed the stream";
              } else if (action === "pause") {
                room.pausedElapsed = getElapsedSeconds(room);
                room.status = "waiting";
                sysText = "Host paused the stream";
              } else if (action === "end") {
                room.pausedElapsed = getElapsedSeconds(room);
                room.status = "ended";
                sysText = "Host ended the room";
              } else if (action === "change_episode" && episodeId) {
                room.episodeId = String(episodeId);
                room.episodeNum = episodeNum || room.episodeNum;
                room.serverType = serverType || room.serverType;
                room.pausedElapsed = 0;
                room.startedAt = Date.now();
                room.status = "live";
                sysText = `Host changed to episode ${room.episodeNum}`;
              }

              if (sysText) {
                const sysMsg = {
                  id: `${Date.now()}-sys`,
                  isSystem: true,
                  text: sysText,
                  time: Date.now(),
                };
                room.messages.push(sysMsg);
                if (room.messages.length > 100) room.messages.shift();
                io.to(roomId).emit("w2g:chat_message", sysMsg);
              }

              io.to(roomId).emit("w2g:room_state", {
                room: serializeRoom(room),
              });
            }
          );

          socket.on("disconnect", () => {
            if (currentRoomId && rooms.has(currentRoomId)) {
              const room = rooms.get(currentRoomId);
              room.viewers.delete(socket.id);
              io.to(currentRoomId).emit("w2g:viewers", {
                viewers: room.viewers.size,
              });
            }
          });
        });
      }

      server.middlewares.use("/w2g-api", async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        const urlObj = new URL(req.url || "/", "http://localhost");
        const pathname = urlObj.pathname;

        if (req.method === "GET" && pathname === "/rooms") {
          const statusFilter = urlObj.searchParams.get("status");
          let list = Array.from(rooms.values()).sort(
            (a, b) => b.createdAt - a.createdAt
          );
          if (statusFilter && statusFilter !== "all") {
            list = list.filter((r) => r.status === statusFilter);
          }
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              data: list.map(serializeRoom),
            })
          );
          return;
        }

        if (req.method === "POST" && pathname === "/rooms") {
          try {
            const body = await readJsonBody(req);
            const roomId = generateRoomId();
            const hostToken = Math.random().toString(36).slice(2) + Date.now();
            const now = Date.now();

            const room = {
              roomId,
              animeId: String(body.animeId || ""),
              slugId: String(body.slugId || body.animeId || ""),
              title: body.title || "Untitled Anime",
              japanese_title: body.japanese_title || body.title || "",
              poster: body.poster || "",
              score: body.score || "",
              showType: body.showType || "TV",
              duration: body.duration || "24 min",
              totalEpisodes: body.totalEpisodes || 1,
              episodeId: String(body.episodeId || ""),
              episodeNum: body.episodeNum || 1,
              serverType: body.serverType === "dub" ? "dub" : "sub",
              hostName: (body.hostName || "Guest").slice(0, 24),
              hostToken,
              status: "live",
              createdAt: now,
              startedAt: now,
              pausedElapsed: 0,
              viewers: new Set(),
              messages: [
                {
                  id: `sys-${now}`,
                  user: "System",
                  text: `${(body.hostName || "Guest").slice(
                    0,
                    24
                  )} started Watch2Gether for ${body.title || "this anime"}!`,
                  time: now,
                  isSystem: true,
                },
              ],
            };

            rooms.set(roomId, room);
            res.statusCode = 201;
            res.end(
              JSON.stringify({
                ok: true,
                room: serializeRoom(room),
                hostToken,
              })
            );
          } catch (err) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: err.message }));
          }
          return;
        }

        const roomMatch = pathname.match(/^\/rooms\/([^/]+)$/);
        if (req.method === "GET" && roomMatch) {
          const room = rooms.get(roomMatch[1]);
          if (!room) {
            res.statusCode = 404;
            res.end(JSON.stringify({ ok: false, error: "Room not found" }));
            return;
          }
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              room: serializeRoom(room),
              messages: room.messages,
            })
          );
          return;
        }

        res.statusCode = 404;
        res.end(JSON.stringify({ ok: false, error: "Not found" }));
      });
    },
  };
}
