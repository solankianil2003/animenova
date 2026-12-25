import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faUsers,
  faPlay,
  faSearch,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import {
  createW2GRoom,
  fetchW2GRooms,
  formatRelativeTime,
  getHostToken,
} from "@/src/utils/watch2gether.utils";
import { useAuth } from "@/src/context/AuthContext";
import getSearch from "@/src/utils/getSearch.utils";
import getEpisodes from "@/src/utils/getEpisodes.utils";
import { extractAnikotoId } from "@/src/utils/anikotoSeries.utils";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";
import { updatePageSeo } from "@/src/utils/seo.utils";
import "./Watch2Gether.css";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "waiting", label: "Waiting" },
  { key: "ended", label: "Ended" },
];

// anikoto ke .time strip me status text
const TIME_LABEL = {
  live: "Live now",
  waiting: "Waiting to start",
  ended: "Ended",
};

export default function Watch2Gether() {
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState("all");
  const [myRoomsOnly, setMyRoomsOnly] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create room modal state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedAnime, setSelectedAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [selectedEp, setSelectedEp] = useState(null);
  const [serverType, setServerType] = useState("sub");
  const [creating, setCreating] = useState(false);

  const loadRooms = async (status) => {
    setLoading(true);
    try {
      const list = await fetchW2GRooms(status);
      setRooms(list);
    } catch (err) {
      console.error("Failed to fetch Watch2Gether rooms:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms(activeStatus);
  }, [activeStatus]);

  useEffect(() => {
    if (!showCreateModal) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await getSearch(trimmed, 1);
        setSearchResults((res?.data || []).slice(0, 8));
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, showCreateModal]);

  const handleSelectAnime = async (anime) => {
    setSelectedAnime(anime);
    setEpisodes([]);
    setSelectedEp(null);
    const numericId = extractAnikotoId(anime.id);
    const epData = await getEpisodes(numericId);
    const list = epData?.episodes || [];
    setEpisodes(list);
    if (list.length > 0) {
      setSelectedEp(list[0]);
    }
  };

  const handleOpenCreate = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setShowCreateModal(true);
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!selectedAnime || !selectedEp) return;
    setCreating(true);
    try {
      const numericId = extractAnikotoId(selectedAnime.id);
      const epEmbedId =
        selectedEp.episode_embed_id ||
        selectedEp.id?.match(/ep=(\d+)/)?.[1] ||
        "";

      const room = await createW2GRoom({
        animeId: numericId,
        slugId: selectedAnime.id,
        title: selectedAnime.title,
        japanese_title: selectedAnime.japanese_title,
        poster: selectedAnime.poster,
        score: selectedAnime.tvInfo?.rating || "",
        showType: selectedAnime.tvInfo?.showType || "TV",
        duration: selectedAnime.tvInfo?.duration || "24 min",
        totalEpisodes: episodes.length,
        episodeId: epEmbedId,
        episodeNum: selectedEp.episode_no || 1,
        serverType,
        hostName: user.username,
      });

      setShowCreateModal(false);
      navigate(`/watch2gether/${room.roomId}`);
    } catch (err) {
      console.error("Failed to create Watch2Gether room:", err);
    } finally {
      setCreating(false);
    }
  };

  const visibleRooms = useMemo(() => {
    if (!myRoomsOnly) return rooms;
    return rooms.filter((r) => Boolean(getHostToken(r.roomId)));
  }, [rooms, myRoomsOnly]);

  return (
    <div className="w2g-page">
      <div className="w2g-list-container">
        {/* Heading */}
        <h2 className="w2g-heading">Browse</h2>

        {/* Filters + actions */}
        <nav className="w2g-nav">
          <div className="room-types">
            <div className="room-filters">
              {STATUS_TABS.map((tab) => (
                <a
                  key={tab.key}
                  className={
                    !myRoomsOnly && activeStatus === tab.key ? "active" : ""
                  }
                  onClick={() => {
                    setMyRoomsOnly(false);
                    setActiveStatus(tab.key);
                  }}
                >
                  {tab.label}
                </a>
              ))}
            </div>
            <div className="room-actions">
              <button
                className="w2g-btn w2g-btn-primary"
                onClick={handleOpenCreate}
              >
                <FontAwesomeIcon icon={faPlus} />
                Create Room
              </button>
              <button
                className={`w2g-btn w2g-btn-light ${myRoomsOnly ? "active" : ""}`}
                onClick={() => setMyRoomsOnly((prev) => !prev)}
              >
                My Rooms
              </button>
            </div>
          </div>
        </nav>

        {/* Rooms */}
        {loading ? (
          <div className="w2g-loading">
            <BouncingLoader />
          </div>
        ) : visibleRooms.length === 0 ? (
          <div className="w2g-empty">
            <FontAwesomeIcon icon={faUsers} />
            <h2>
              {myRoomsOnly
                ? "You haven't created any rooms yet"
                : "No Watch2Gether rooms yet"}
            </h2>
            <p>
              Start a new Watch2Gether room for any anime, or click &quot;Watch
              Together&quot; from any anime&apos;s Watch page.
            </p>
            <button
              className="w2g-btn w2g-btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              Create First Room
            </button>
          </div>
        ) : (
          <div className="w2g-items">
            {visibleRooms.map((room) => (
              <div className={`w2g-item ${room.status}`} key={room.roomId}>
                <Link className="inner" to={`/watch2gether/${room.roomId}`}>
                  <div className="screen">
                    <div
                      className="bg"
                      style={{
                        backgroundImage: `url('${room.poster || ""}')`,
                      }}
                    />
                    <div className="anime">
                      <div className="inner">
                        <div className="poster">
                          <span>
                            <img
                              src={room.poster || "/404.png"}
                              alt={room.title}
                            />
                          </span>
                        </div>
                        <div className="info">
                          <div className="status">
                            <span></span>
                          </div>
                          <div className="name">{room.title}</div>
                          <div className="meta">
                            <span>EP {room.episodeNum}</span>
                            <span>
                              {room.serverType === "dub" ? "Dubbed" : "Subbed"}
                            </span>
                            {room.duration && room.duration !== "N/A" && (
                              <span>{room.duration}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="time">
                      <span>{TIME_LABEL[room.status] || "Ended"}</span>
                    </div>
                  </div>
                  <div className="room">
                    <div className="avatar">
                      {(room.hostName || "G").charAt(0).toUpperCase()}
                    </div>
                    <div className="info">
                      <div className="name">{room.hostName}</div>
                      <div className="created">
                        <strong>Created</strong>
                        <time>{formatRelativeTime(room.createdAt)}</time>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[10000000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#201F31] border border-white/10 rounded-2xl w-full max-w-xl p-6 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-[#ffe0a6]">
                Create Watch2Gether Room
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-white text-lg"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="flex flex-col gap-4">
              <div className="bg-[#2B2A3C] rounded-lg px-3 py-2 text-xs text-gray-300">
                Hosting as{" "}
                <span className="font-bold text-[#ffe0a6]">
                  {user?.username}
                </span>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">
                  Search Anime
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type anime name (e.g. One Piece, Naruto)..."
                    className="w-full bg-[#2B2A3C] rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#ffe0a6]"
                  />
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="absolute left-3 top-2.5 text-gray-400 text-sm"
                  />
                </div>
                {searching && (
                  <p className="text-xs text-gray-400 mt-2">Searching...</p>
                )}
                {searchResults.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto bg-[#2B2A3C] rounded-lg divide-y divide-white/10">
                    {searchResults.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => handleSelectAnime(item)}
                        className={`w-full text-left px-3 py-2 flex items-center gap-3 hover:bg-[#373646] transition ${
                          selectedAnime?.id === item.id ? "bg-[#373646]" : ""
                        }`}
                      >
                        <img
                          src={item.poster || "/404.png"}
                          alt={item.title}
                          className="w-9 h-12 object-cover rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-gray-400">
                            {item.tvInfo?.showType || "TV"}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedAnime && (
                <div className="bg-[#2B2A3C] rounded-lg p-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#ffe0a6] truncate">
                      Selected: {selectedAnime.title}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-300 mb-1">
                        Episode
                      </label>
                      <select
                        value={selectedEp?.episode_embed_id || ""}
                        onChange={(e) => {
                          const found = episodes.find(
                            (ep) =>
                              String(ep.episode_embed_id) === e.target.value
                          );
                          setSelectedEp(found || null);
                        }}
                        className="w-full bg-[#201F31] rounded-lg px-3 py-2 text-sm outline-none"
                      >
                        {episodes.map((ep) => (
                          <option
                            key={ep.episode_embed_id}
                            value={ep.episode_embed_id}
                          >
                            Episode {ep.episode_no}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-300 mb-1">
                        Audio
                      </label>
                      <select
                        value={serverType}
                        onChange={(e) => setServerType(e.target.value)}
                        className="w-full bg-[#201F31] rounded-lg px-3 py-2 text-sm outline-none"
                      >
                        <option value="sub">Subbed</option>
                        <option value="dub">Dubbed</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!selectedAnime || !selectedEp || creating}
                className="bg-[#ffe0a6] disabled:opacity-50 text-black font-bold py-2.5 rounded-full flex items-center justify-center gap-2 mt-2"
              >
                <FontAwesomeIcon icon={faPlay} />
                {creating ? "Creating Room..." : "Start Watch2Gether"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
