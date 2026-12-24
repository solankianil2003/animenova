import axios from "axios";

const USERNAME_KEY = "w2g_username";
const HOST_TOKENS_KEY = "w2g_host_tokens";

export function getWatch2GetherUsername() {
  let saved = localStorage.getItem(USERNAME_KEY);
  if (!saved) {
    saved = `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem(USERNAME_KEY, saved);
  }
  return saved;
}

export function setWatch2GetherUsername(name) {
  const clean = (name || "").trim().slice(0, 24) || getWatch2GetherUsername();
  localStorage.setItem(USERNAME_KEY, clean);
  return clean;
}

export function saveHostToken(roomId, hostToken) {
  try {
    const tokens = JSON.parse(localStorage.getItem(HOST_TOKENS_KEY) || "{}");
    tokens[roomId] = hostToken;
    localStorage.setItem(HOST_TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // ignore storage errors
  }
}

export function getHostToken(roomId) {
  try {
    const tokens = JSON.parse(localStorage.getItem(HOST_TOKENS_KEY) || "{}");
    return tokens[roomId] || null;
  } catch {
    return null;
  }
}

export async function fetchW2GRooms(status = "all") {
  const res = await axios.get(`/w2g-api/rooms?status=${encodeURIComponent(status)}`);
  return res?.data?.data || [];
}

export async function fetchW2GRoom(roomId) {
  const res = await axios.get(`/w2g-api/rooms/${encodeURIComponent(roomId)}`);
  return res?.data || null;
}

export async function createW2GRoom(payload) {
  const hostName = payload.hostName || getWatch2GetherUsername();
  const res = await axios.post("/w2g-api/rooms", {
    ...payload,
    hostName,
  });
  const { room, hostToken } = res.data;
  if (room?.roomId && hostToken) {
    saveHostToken(room.roomId, hostToken);
  }
  return room;
}

export function formatRelativeTime(timestampMs) {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}
