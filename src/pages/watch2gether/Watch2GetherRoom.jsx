import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUsers,
  faSyncAlt,
  faShareAlt,
  faPaperPlane,
  faPlay,
  faPause,
  faStop,
  faCheck,
  faArrowLeft,
} from "@fortawesome/free-solid-svg-icons";
import {
  fetchW2GRoom,
  formatRelativeTime,
  getHostToken,
} from "@/src/utils/watch2gether.utils";
import { useAuth } from "@/src/context/AuthContext";
import getEpisodes from "@/src/utils/getEpisodes.utils";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";

const QUICK_EMOJIS = ["🔥", "😂", "❤️", "😮", "👏", "😭"];

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = String(Math.floor(s / 3600)).padStart(2, "0");
  const mins = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const secs = String(s % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export default function Watch2GetherRoom() {
  const { roomId } = useParams();
  const { user, openAuthModal } = useAuth();
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [viewers, setViewers] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [syncNonce, setSyncNonce] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [episodes, setEpisodes] = useState([]);

  const socketRef = useRef(null);
  const chatEndRef = useRef(null);
  const hostToken = getHostToken(roomId);
  const isHost =
    Boolean(hostToken) &&
    Boolean(user?.username) &&
    (!room?.hostName || user.username === room.hostName);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchW2GRoom(roomId);
        if (!active) return;
        setRoom(data.room);
        setMessages(data.messages || []);
        setViewers(data.room?.viewers || 1);
        setElapsedSeconds(data.room?.elapsedSeconds || 0);

        if (data.room?.animeId) {
          const epRes = await getEpisodes(data.room.animeId);
          if (active) setEpisodes(epRes?.episodes || []);
        }
      } catch (err) {
        if (active) setError("Room not found or ended.");
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [roomId]);

  useEffect(() => {
    const socket = io({ path: "/w2g-socket" });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("w2g:join", {
        roomId,
        username: user?.username || "Guest",
      });
    });

    socket.on("w2g:room_state", ({ room: nextRoom, messages: nextMsgs }) => {
      if (nextRoom) {
        setRoom(nextRoom);
        setElapsedSeconds(nextRoom.elapsedSeconds || 0);
        setSyncNonce((n) => n + 1);
      }
      if (Array.isArray(nextMsgs)) {
        setMessages(nextMsgs);
      }
    });

    socket.on("w2g:viewers", ({ viewers: count }) => {
      if (typeof count === "number") setViewers(count);
    });

    socket.on("w2g:chat_message", (msg) => {
      setMessages((prev) => [...prev.slice(-99), msg]);
    });

    socket.on("w2g:error", ({ message }) => {
      setError(message || "Room unavailable");
    });

    return () => {
      socket.disconnect();
    };
  }, [roomId]);

  useEffect(() => {
    if (!room || room.status !== "live") return;
    const timer = setInterval(() => {
      if (room.startedAt) {
        setElapsedSeconds(
          Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000))
        );
      } else {
        setElapsedSeconds((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [room]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    const clean = chatInput.trim();
    if (!clean || !socketRef.current) return;
    socketRef.current.emit("w2g:chat", {
      roomId,
      username: user.username,
      text: clean,
    });
    setChatInput("");
  };

  const handleHostAction = (action, extra = {}) => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit("w2g:sync_control", {
      roomId,
      hostToken,
      action,
      ...extra,
    });
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const baseEmbed =
    import.meta.env.VITE_BASE_IFRAME_URL || "https://megaplay.buzz/stream/s-2";
  const iframeSrc = useMemo(() => {
    if (!room?.episodeId || room?.status !== "live") return "";
    const currentSyncSec =
      room.startedAt
        ? Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000))
        : room.elapsedSeconds || 0;
    const unixNow = Math.floor(Date.now() / 1000);
    return `${baseEmbed}/${room.episodeId}/${room.serverType}?time=${currentSyncSec}&unix=${unixNow}&sync=${syncNonce}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseEmbed, room?.episodeId, room?.serverType, room?.status, syncNonce]);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center pt-[80px]">
        <BouncingLoader />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center gap-4 pt-[80px] text-white px-4 text-center">
        <h1 className="text-2xl font-bold text-[#ffe0a6]">
          {error || "Room not found"}
        </h1>
        <Link
          to="/watch2gether"
          className="bg-[#ffe0a6] text-black font-bold px-5 py-2 rounded-full"
        >
          Back to Watch2Gether
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full px-4 pt-[92px] pb-14 text-white max-[600px]:pt-[76px]">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <Link
          to="/watch2gether"
          className="text-sm text-gray-300 hover:text-[#ffe0a6] flex items-center gap-2"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          All Watch2Gether Rooms
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setSyncNonce((n) => n + 1)}
            className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3.5 py-2 rounded-full flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={faSyncAlt} />
            LIVE Sync
          </button>
          <button
            onClick={handleCopyInvite}
            className="bg-[#2B2A3C] hover:bg-[#373646] text-[#ffe0a6] text-xs font-bold px-3.5 py-2 rounded-full flex items-center gap-1.5 transition"
          >
            <FontAwesomeIcon icon={copied ? faCheck : faShareAlt} />
            {copied ? "Copied Link!" : "Invite Friends"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,72%),minmax(0,28%)] gap-5 max-[1100px]:grid-cols-1">
        {/* Player + Info Column */}
        <div className="flex flex-col gap-4">
          <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-white/10">
            {room.status === "ended" ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-gray-300">
                <p className="text-lg font-bold text-[#ffe0a6]">
                  This Watch2Gether session has ended
                </p>
                <Link
                  to={`/watch/${room.slugId}`}
                  className="bg-[#ffe0a6] text-black font-bold px-5 py-2 rounded-full text-sm"
                >
                  Continue Watching Solo
                </Link>
              </div>
            ) : room.status === "waiting" ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center gap-4 text-center px-4">
                {room.poster && (
                  <img
                    src={room.poster || "/404.png"}
                    alt={room.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm"
                  />
                )}
                <div className="relative z-10 flex flex-col items-center gap-3 max-w-md w-full bg-[#141622]/90 border border-white/10 rounded-2xl p-5 backdrop-blur-md">
                  <div className="w-11 h-11 rounded-full bg-[#ffe0a6] text-black font-bold flex items-center justify-center uppercase text-base">
                    {(room.hostName || "H").charAt(0)}
                  </div>
                  <span className="bg-amber-500 text-black text-[11px] font-bold uppercase px-3 py-0.5 rounded-full">
                    Paused at {formatClock(elapsedSeconds)}
                  </span>
                  <p className="text-base sm:text-lg font-bold text-white">
                    This show will be started by{" "}
                    <span className="text-[#ffe0a6]">{room.hostName}</span>
                  </p>
                  <div className="w-full flex flex-col gap-1.5 text-left">
                    <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider text-center">
                      Share live to friends
                    </p>
                    <div className="flex items-center gap-2 bg-[#0b0c14] border border-white/10 rounded-lg px-3 py-1.5">
                      <input
                        type="text"
                        readOnly
                        value={window.location.href}
                        className="flex-1 bg-transparent text-xs text-gray-300 outline-none truncate"
                      />
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="text-xs font-bold text-[#ffe0a6] hover:underline shrink-0"
                      >
                        {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                  {isHost && (
                    <button
                      onClick={() => handleHostAction("resume")}
                      className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold px-6 py-2.5 rounded-full flex items-center gap-2 transition mt-1"
                    >
                      <FontAwesomeIcon icon={faPlay} />
                      Resume Live
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <iframe
                key={syncNonce}
                src={iframeSrc}
                className="w-full h-full"
                allowFullScreen
                title={`${room.title} Watch2Gether`}
              />
            )}
          </div>

          {/* Room Info + Host Controls */}
          <div className="bg-[#2B2A3C] rounded-xl p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      room.status === "live"
                        ? "bg-red-600 text-white"
                        : room.status === "waiting"
                        ? "bg-amber-500 text-black"
                        : "bg-gray-600 text-gray-200"
                    }`}
                  >
                    {room.status}
                  </span>
                  <span className="bg-[#ffe0a6] text-black text-xs font-bold px-2 py-0.5 rounded">
                    EP {room.episodeNum}
                    {room.totalEpisodes ? ` / ${room.totalEpisodes}` : ""}
                  </span>
                  <span className="bg-[#201F31] text-white text-xs font-semibold uppercase px-2 py-0.5 rounded">
                    {room.serverType}
                  </span>
                </div>
                <h1 className="text-xl font-bold mt-2 text-white">
                  {room.title}
                </h1>
                <p className="text-xs text-gray-400 mt-1">
                  Hosted by <span className="text-[#ffe0a6]">{room.hostName}</span>{" "}
                  • {formatRelativeTime(room.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-3 text-sm flex-wrap">
                <div className="bg-[#201F31] px-3 py-1.5 rounded-lg flex items-center gap-2">
                  <FontAwesomeIcon icon={faUsers} className="text-[#ffe0a6]" />
                  <span className="font-bold">{viewers}</span>
                  <span className="text-xs text-gray-400">viewers</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-sm">
                  {formatClock(elapsedSeconds)
                    .split(":")
                    .map((seg, i) => (
                      <span key={i} className="flex items-center gap-1">
                        <span className="bg-[#201F31] text-[#ffe0a6] font-bold px-2 py-1 rounded">
                          {seg}
                        </span>
                        {i < 2 && <span className="text-gray-500">:</span>}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {isHost && room.status !== "ended" && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {room.status === "live" ? (
                    <button
                      onClick={() => handleHostAction("pause")}
                      className="bg-amber-500 text-black text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
                    >
                      <FontAwesomeIcon icon={faPause} />
                      Pause Room
                    </button>
                  ) : (
                    <button
                      onClick={() => handleHostAction("resume")}
                      className="bg-emerald-500 text-black text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
                    >
                      <FontAwesomeIcon icon={faPlay} />
                      Resume Live
                    </button>
                  )}
                  <button
                    onClick={() => handleHostAction("end")}
                    className="bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
                  >
                    <FontAwesomeIcon icon={faStop} />
                    End Room
                  </button>
                </div>

                {episodes.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Switch Ep:</span>
                    <select
                      value={room.episodeId}
                      onChange={(e) => {
                        const ep = episodes.find(
                          (item) =>
                            String(item.episode_embed_id) === e.target.value
                        );
                        if (ep) {
                          handleHostAction("change_episode", {
                            episodeId: ep.episode_embed_id,
                            episodeNum: ep.episode_no,
                            serverType: room.serverType,
                          });
                        }
                      }}
                      className="bg-[#201F31] text-white text-xs rounded-lg px-2.5 py-1.5 outline-none"
                    >
                      {episodes.map((ep) => (
                        <option
                          key={ep.episode_embed_id}
                          value={ep.episode_embed_id}
                        >
                          EP {ep.episode_no}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 text-xs pt-2 border-t border-white/10">
              <Link
                to={`/detail/${room.slugId}`}
                className="text-[#ffe0a6] hover:underline font-semibold"
              >
                Anime Details
              </Link>
              <span className="text-gray-600">•</span>
              <Link
                to={`/watch/${room.slugId}?ep=${room.episodeId}`}
                className="text-gray-300 hover:text-[#ffe0a6]"
              >
                Open Solo Watch Page
              </Link>
            </div>
          </div>

          {/* Anime Info Card (matching anikoto.cz room layout) */}
          <div className="bg-[#2B2A3C] rounded-xl p-4 flex gap-4 items-center max-[540px]:flex-col max-[540px]:items-start">
            {room.poster && (
              <img
                src={room.poster || "/404.png"}
                alt={room.title}
                className="w-[72px] h-[102px] object-cover rounded-lg shrink-0"
              />
            )}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <h2 className="font-bold text-base text-white truncate">
                {room.title}
              </h2>
              <div className="flex items-center gap-2 flex-wrap text-xs">
                {room.score && (
                  <span className="bg-[#ffe0a6] text-black font-bold px-2 py-0.5 rounded">
                    ★ {room.score}
                  </span>
                )}
                <span className="bg-[#201F31] text-gray-200 px-2 py-0.5 rounded">
                  {room.showType || "TV"}
                </span>
                <span className="bg-[#201F31] text-gray-200 px-2 py-0.5 rounded">
                  {room.duration || "24 min"}
                </span>
              </div>
              <div className="pt-1">
                <Link
                  to={`/watch/${room.slugId}?ep=${room.episodeId}`}
                  className="inline-block bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold px-4 py-1.5 rounded-full transition"
                >
                  Go to watch page
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Live Chat Column */}
        <div className="bg-[#2B2A3C] rounded-xl flex flex-col h-[540px] max-[1100px]:h-[420px] border border-white/10">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#ffe0a6]">Live Chat</h2>
            {user ? (
              <span className="text-xs font-semibold text-gray-300 bg-[#201F31] px-2.5 py-1 rounded-md">
                {user.username}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="text-xs font-bold bg-[#ffe0a6] text-black px-2.5 py-1 rounded-md"
              >
                Sign In to Chat
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`text-sm break-words ${
                  msg.isSystem
                    ? "text-xs text-[#ffe0a6] bg-[#201F31] px-2.5 py-1.5 rounded-lg"
                    : ""
                }`}
              >
                {!msg.isSystem && (
                  <span className="font-bold text-[#ffe0a6] mr-1.5">
                    {msg.user}:
                  </span>
                )}
                <span className="text-gray-200">{msg.text}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="px-3 pt-2 flex gap-1.5 border-t border-white/10">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setChatInput((prev) => `${prev}${emoji}`)}
                className="text-sm hover:scale-125 transition px-1"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="p-3 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={user ? "Say something..." : "Sign in to chat..."}
              className="flex-1 bg-[#201F31] rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[#ffe0a6]"
            />
            <button
              type="submit"
              className="bg-[#ffe0a6] text-black font-bold px-3.5 py-2 rounded-lg hover:bg-[#ffd27d] transition"
            >
              <FontAwesomeIcon icon={faPaperPlane} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
