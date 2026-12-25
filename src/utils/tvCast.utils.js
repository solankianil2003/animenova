import Peer from "peerjs";

const LOCAL_TV_KEY = "animenova_tv_cast_sessions_v1";
const CHANNEL_NAME = "animenova-tv-cast";
const PEER_PREFIX = "animenova-tv-";

function readLocalSessions() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_TV_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function writeLocalSession(session) {
  if (!session?.code) return;
  try {
    const all = readLocalSessions();
    all[session.code] = session;
    localStorage.setItem(LOCAL_TV_KEY, JSON.stringify(all));
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "session:update", session });
      ch.close();
    }
  } catch {
    // ignore storage errors
  }
}

export function subscribeTvCastUpdates(code, onUpdate) {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (event) => {
    const session = event.data?.session;
    if (session && session.code === code) {
      onUpdate(session);
    }
  };
  return () => ch.close();
}

/**
 * Starts a WebRTC PeerJS host on Mobile/Desktop controller so TV can connect
 * directly across any network (including Vercel) without needing a shared DB.
 */
export function startTvCastHost(initialSession, { onConnected, onSessionSync } = {}) {
  let latestSession = { ...initialSession };
  const conns = new Set();
  const peer = new Peer(`${PEER_PREFIX}${initialSession.code}`);

  peer.on("connection", (conn) => {
    conns.add(conn);
    conn.on("open", () => {
      latestSession = { ...latestSession, connected: true, updatedAt: Date.now() };
      writeLocalSession(latestSession);
      conn.send({ type: "session:sync", session: latestSession });
      onConnected?.(latestSession);
      onSessionSync?.(latestSession);
    });
    conn.on("close", () => {
      conns.delete(conn);
    });
  });

  return {
    pushUpdate(nextSession) {
      latestSession = { ...nextSession, connected: conns.size > 0 || nextSession.connected };
      writeLocalSession(latestSession);
      conns.forEach((conn) => {
        if (conn.open) {
          conn.send({ type: "session:sync", session: latestSession });
        }
      });
    },
    destroy() {
      const stopped = { ...latestSession, action: "stop", updatedAt: Date.now() };
      conns.forEach((conn) => {
        if (conn.open) {
          conn.send({ type: "session:sync", session: stopped });
        }
        conn.close();
      });
      conns.clear();
      peer.destroy();
    },
  };
}

/**
 * Connects TV receiver to Mobile/Desktop PeerJS host in real time.
 */
export function connectTvCastClient(code, { onSession, onError } = {}) {
  const peer = new Peer();
  let conn = null;
  let destroyed = false;

  peer.on("open", () => {
    if (destroyed) return;
    conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
    conn.on("data", (msg) => {
      if (msg?.type === "session:sync" && msg.session) {
        writeLocalSession(msg.session);
        onSession?.(msg.session);
      }
    });
    conn.on("error", (err) => {
      onError?.(err);
    });
  });

  peer.on("error", (err) => {
    onError?.(err);
  });

  return () => {
    destroyed = true;
    conn?.close();
    peer.destroy();
  };
}

export async function createTvCastSession(payload) {
  try {
    const res = await fetch("/tv-cast-api/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.session) {
        writeLocalSession(data.session);
        return data.session;
      }
    }
  } catch {
    // fallback below
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const session = {
    code,
    ...payload,
    action: "play",
    seekOffset: 0,
    commandSeq: 1,
    connected: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  writeLocalSession(session);
  return session;
}

export async function getTvCastSession(code, { isTv = false } = {}) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) return null;

  try {
    const res = await fetch(
      `/tv-cast-api/session?code=${encodeURIComponent(cleanCode)}${
        isTv ? "&tv=1" : ""
      }`
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.session) {
        writeLocalSession(data.session);
        return data.session;
      }
    }
  } catch {
    // fallback to localStorage
  }

  const all = readLocalSessions();
  const local = all[cleanCode] || null;
  if (local && isTv && !local.connected) {
    local.connected = true;
    local.updatedAt = Date.now();
    writeLocalSession(local);
  }
  return local;
}

export async function sendTvCastControl(code, updates) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) return null;

  try {
    const res = await fetch("/tv-cast-api/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: cleanCode, ...updates }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.session) {
        writeLocalSession(data.session);
        return data.session;
      }
    }
  } catch {
    // fallback
  }

  const all = readLocalSessions();
  const existing = all[cleanCode];
  if (!existing) return null;
  const updated = {
    ...existing,
    ...updates,
    commandSeq: (existing.commandSeq || 1) + 1,
    updatedAt: Date.now(),
  };
  writeLocalSession(updated);
  return updated;
}

export async function disconnectTvCastSession(code) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) return;

  try {
    await fetch("/tv-cast-api/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: cleanCode }),
    });
  } catch {
    // ignore
  }

  const all = readLocalSessions();
  if (all[cleanCode]) {
    all[cleanCode].action = "stop";
    all[cleanCode].commandSeq = (all[cleanCode].commandSeq || 1) + 1;
    all[cleanCode].updatedAt = Date.now();
    writeLocalSession(all[cleanCode]);
  }
}
