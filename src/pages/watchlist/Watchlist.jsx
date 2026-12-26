import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faClosedCaptioning,
  faDownload,
  faEye,
  faEyeSlash,
  faFilter,
  faFolder,
  faMicrophone,
  faTimes,
  faTrash,
  faUpload,
} from "@fortawesome/free-solid-svg-icons";
import { WATCHLIST_STATUSES } from "@/src/utils/watchlist.utils";
import { useAuth } from "@/src/context/AuthContext";
import MemberLayout from "@/src/components/member/MemberLayout";

export default function Watchlist() {
  const { watchlist, updateWatchlist } = useAuth();

  const [activeTab, setActiveTab] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [typeInput, setTypeInput] = useState("");
  const [langInput, setLangInput] = useState("");
  const [sortInput, setSortInput] = useState("default");

  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    type: "",
    language: "",
    sort: "default",
  });
  const [openMenuId, setOpenMenuId] = useState(null);
  const [backupMsg, setBackupMsg] = useState("");
  const fileInputRef = useRef(null);

  const handleExportBackup = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        watchlist:
          watchlist?.length > 0
            ? watchlist
            : JSON.parse(localStorage.getItem("animenova_watchlist") || "[]"),
        continueWatching: JSON.parse(
          localStorage.getItem("continueWatching") || "[]"
        ),
        watchedEpisodes: JSON.parse(
          localStorage.getItem("animenova_watched_episodes_v1") || "{}"
        ),
        streak: JSON.parse(
          localStorage.getItem("animenova_watch_streak_v1") || "null"
        ),
        reminders: JSON.parse(
          localStorage.getItem("animenova_episode_reminders_v1") || "[]"
        ),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `animenova-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg("Backup downloaded!");
      setTimeout(() => setBackupMsg(""), 3500);
    } catch {
      setBackupMsg("Could not export backup.");
    }
  };

  const handleImportBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (Array.isArray(data.watchlist)) {
        localStorage.setItem(
          "animenova_watchlist",
          JSON.stringify(data.watchlist)
        );
        for (const item of data.watchlist) {
          if (item?.id) {
            await updateWatchlist(item, item.listStatus || "watching");
          }
        }
      }
      if (Array.isArray(data.continueWatching)) {
        localStorage.setItem(
          "continueWatching",
          JSON.stringify(data.continueWatching)
        );
      }
      if (data.watchedEpisodes && typeof data.watchedEpisodes === "object") {
        localStorage.setItem(
          "animenova_watched_episodes_v1",
          JSON.stringify(data.watchedEpisodes)
        );
      }
      if (data.streak && typeof data.streak === "object") {
        localStorage.setItem(
          "animenova_watch_streak_v1",
          JSON.stringify(data.streak)
        );
        window.dispatchEvent(new Event("animenova:streak-updated"));
      }
      if (Array.isArray(data.reminders)) {
        localStorage.setItem(
          "animenova_episode_reminders_v1",
          JSON.stringify(data.reminders)
        );
        window.dispatchEvent(new Event("animenova:reminders-changed"));
      }
      setBackupMsg("Backup restored! Refreshing...");
      setTimeout(() => window.location.reload(), 900);
    } catch {
      setBackupMsg("Invalid backup file.");
    }
  };

  const filtered = useMemo(() => {
    let list =
      activeTab === "all"
        ? [...watchlist]
        : watchlist.filter((item) => item.listStatus === activeTab);

    if (appliedFilters.search.trim()) {
      const q = appliedFilters.search.trim().toLowerCase();
      list = list.filter((item) =>
        `${item.title} ${item.japanese_title || ""}`.toLowerCase().includes(q)
      );
    }
    if (appliedFilters.type) {
      list = list.filter(
        (item) =>
          (item.tvInfo?.showType || "TV").toLowerCase() ===
          appliedFilters.type.toLowerCase()
      );
    }
    if (appliedFilters.language === "sub") {
      list = list.filter((item) => Number(item.tvInfo?.sub) > 0);
    } else if (appliedFilters.language === "dub") {
      list = list.filter((item) => Number(item.tvInfo?.dub) > 0);
    }

    if (appliedFilters.sort === "title") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else if (appliedFilters.sort === "score") {
      list.sort(
        (a, b) =>
          (parseFloat(b.tvInfo?.rating) || 0) -
          (parseFloat(a.tvInfo?.rating) || 0)
      );
    }
    return list;
  }, [watchlist, activeTab, appliedFilters]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    setAppliedFilters({
      search: searchInput,
      type: typeInput,
      language: langInput,
      sort: sortInput,
    });
  };

  const selectCls =
    "bg-[#141622] border border-white/10 rounded-lg px-2.5 py-2 text-xs text-gray-300 outline-none focus:border-[#ffe0a6] w-full";

  return (
    <MemberLayout activeKey="watchlist">
      {/* Helper Tips (exact anikoto.cz lines) */}
      <div className="text-[11.5px] text-gray-400 space-y-1.5 mb-4 leading-relaxed">
        <p>
          - Click on the{" "}
          <FontAwesomeIcon
            icon={faFolder}
            className="text-gray-300 mx-1 inline-block align-middle"
          />{" "}
          menu to change or remove an anime from the list.
        </p>
        <p>
          - Use the status tabs and filters below to organize your saved anime.
        </p>
        <p>
          - Click the{" "}
          <FontAwesomeIcon
            icon={faEye}
            className="text-gray-300 mx-1 inline-block align-middle"
          />{" "}
          status menu to toggle Watching and Completed status.
        </p>
      </div>

      {/* Status Tabs + Backup Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs font-semibold">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`transition ${
              activeTab === "all"
                ? "text-white font-bold"
                : "text-gray-400 hover:text-white"
            }`}
          >
            All
          </button>
          {WATCHLIST_STATUSES.map((st) => (
            <button
              type="button"
              key={st.key}
              onClick={() => setActiveTab(st.key)}
              className={`transition ${
                activeTab === st.key
                  ? "text-white font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {backupMsg && (
            <span className="text-[11px] text-emerald-300 font-medium">
              {backupMsg}
            </span>
          )}
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-gray-200 flex items-center gap-1.5 transition"
            title="Download Watchlist & Progress Backup"
          >
            <FontAwesomeIcon icon={faDownload} className="text-[#ffe0a6]" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-gray-200 flex items-center gap-1.5 transition"
            title="Restore Watchlist Backup (.json)"
          >
            <FontAwesomeIcon icon={faUpload} className="text-[#ffbade]" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportBackup}
            className="hidden"
          />
        </div>
      </div>

      {/* 6-Column 2-Row Filter Grid (exact anikoto.cz/member/watch-list) */}
      <form
        onSubmit={handleApplyFilter}
        className="grid grid-cols-6 gap-2.5 mb-6 max-[1100px]:grid-cols-3 max-[540px]:grid-cols-2"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search..."
          className="bg-[#141622] border border-white/10 focus:border-[#ffe0a6] rounded-lg px-3 py-2 text-xs text-white placeholder-gray-400 outline-none w-full"
        />

        <select className={selectCls} defaultValue="">
          <option value="">Select genre</option>
          <option value="Action">Action</option>
          <option value="Adventure">Adventure</option>
          <option value="Comedy">Comedy</option>
          <option value="Drama">Drama</option>
          <option value="Fantasy">Fantasy</option>
          <option value="Romance">Romance</option>
        </select>

        <select className={selectCls} defaultValue="">
          <option value="">Select season</option>
          <option value="Spring">Spring</option>
          <option value="Summer">Summer</option>
          <option value="Fall">Fall</option>
          <option value="Winter">Winter</option>
        </select>

        <select className={selectCls} defaultValue="">
          <option value="">Select year</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>

        <select
          value={typeInput}
          onChange={(e) => setTypeInput(e.target.value)}
          className={selectCls}
        >
          <option value="">Select type</option>
          <option value="TV">TV</option>
          <option value="Movie">Movie</option>
          <option value="OVA">OVA</option>
          <option value="ONA">ONA</option>
          <option value="Special">Special</option>
        </select>

        <select
          value={activeTab === "all" ? "" : activeTab}
          onChange={(e) => setActiveTab(e.target.value || "all")}
          className={selectCls}
        >
          <option value="">Select status</option>
          {WATCHLIST_STATUSES.map((st) => (
            <option key={st.key} value={st.key}>
              {st.label}
            </option>
          ))}
        </select>

        <select
          value={langInput}
          onChange={(e) => setLangInput(e.target.value)}
          className={selectCls}
        >
          <option value="">Select language</option>
          <option value="sub">Subbed</option>
          <option value="dub">Dubbed</option>
        </select>

        <select className={selectCls} defaultValue="">
          <option value="">Select rating</option>
          <option value="G">G</option>
          <option value="PG">PG</option>
          <option value="PG-13">PG-13</option>
          <option value="R">R</option>
        </select>

        <select className={selectCls} defaultValue="">
          <option value="">Select source</option>
          <option value="manga">Manga</option>
          <option value="light_novel">Light Novel</option>
          <option value="original">Original</option>
        </select>

        <select className={selectCls} defaultValue="">
          <option value="">Episode range</option>
          <option value="1-12">1–12</option>
          <option value="13-24">13–24</option>
          <option value="25+">25+</option>
        </select>

        <select
          value={sortInput}
          onChange={(e) => setSortInput(e.target.value)}
          className={selectCls}
        >
          <option value="default">Default</option>
          <option value="title">Title (A–Z)</option>
          <option value="score">Score</option>
        </select>

        <button
          type="submit"
          className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs rounded-lg px-4 py-2 flex items-center justify-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={faFilter} />
          <span>Filter</span>
        </button>
      </form>

      {/* Horizontal List Rows (exact anikoto.cz/member/watch-list design) */}
      {filtered.length === 0 ? (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-12 text-center flex flex-col items-center gap-3">
          <p className="text-sm text-gray-400">
            {watchlist.length === 0
              ? "Your Watch List is empty. Open any anime and click Add to List."
              : "No anime matched these filters."}
          </p>
          <Link
            to="/home"
            className="bg-[#ffe0a6] text-black font-bold px-5 py-2 rounded-full text-xs"
          >
            Browse Anime
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((item) => {
            const statusLabel =
              WATCHLIST_STATUSES.find((s) => s.key === item.listStatus)?.label ||
              "Saved";
            const isWatched = item.listStatus === "completed";
            const menuOpen = openMenuId === item.id;

            return (
              <div
                key={item.id}
                className="bg-[#141622] hover:bg-[#191c2b] border border-white/10 rounded-xl p-3 flex items-center gap-4 relative transition"
              >
                <Link to={`/detail/${item.id}`} className="shrink-0">
                  <img
                    src={item.poster || "/404.png"}
                    alt={item.title}
                    onError={(e) => {
                      e.currentTarget.src = "/404.png";
                    }}
                    className="w-[48px] h-[68px] object-cover rounded-lg bg-[#0c0d14]"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <Link
                    to={`/detail/${item.id}`}
                    className="text-sm font-bold text-white hover:text-[#ffe0a6] line-clamp-1 transition"
                  >
                    {item.title}
                  </Link>

                  <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-400">
                    {/* Folder icon + status dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(menuOpen ? null : item.id)
                        }
                        className="flex items-center gap-1.5 text-[#ffe0a6] hover:underline font-semibold"
                        title="Change status or remove"
                      >
                        <FontAwesomeIcon icon={faFolder} />
                        <span>{statusLabel}</span>
                      </button>

                      {menuOpen && (
                        <div className="absolute left-0 mt-1.5 w-40 bg-[#0c0d14] border border-white/15 rounded-xl shadow-2xl z-30 overflow-hidden">
                          {WATCHLIST_STATUSES.map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={async () => {
                                await updateWatchlist(item, opt.key);
                                setOpenMenuId(null);
                              }}
                              className={`w-full text-left px-3 py-2 text-[11px] flex items-center justify-between hover:bg-white/10 ${
                                item.listStatus === opt.key
                                  ? "text-[#ffe0a6] font-bold"
                                  : "text-gray-200"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {item.listStatus === opt.key && (
                                <FontAwesomeIcon icon={faCheck} />
                              )}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={async () => {
                              await updateWatchlist(item, null);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-2 text-[11px] text-red-400 hover:bg-white/10 border-t border-white/10 flex items-center gap-1.5"
                          >
                            <FontAwesomeIcon icon={faTrash} />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {item.tvInfo?.sub && (
                      <span className="flex items-center gap-1 text-gray-300">
                        <FontAwesomeIcon
                          icon={faClosedCaptioning}
                          className="text-[#B0E3AF]"
                        />
                        {item.tvInfo.sub}
                      </span>
                    )}

                    {item.tvInfo?.dub && (
                      <span className="flex items-center gap-1 text-gray-300">
                        <FontAwesomeIcon
                          icon={faMicrophone}
                          className="text-[#B9E7FF]"
                        />
                        {item.tvInfo.dub}
                      </span>
                    )}

                    <span className="text-gray-400 uppercase font-medium">
                      {item.tvInfo?.showType || "TV"}
                    </span>

                    {/* Eye icon: toggle Completed / Watching */}
                    <button
                      type="button"
                      onClick={() =>
                        updateWatchlist(
                          item,
                          isWatched ? "watching" : "completed"
                        )
                      }
                      className={`transition ${
                        isWatched
                          ? "text-[#ffe0a6]"
                          : "text-gray-400 hover:text-white"
                      }`}
                      title={
                        isWatched
                          ? "Watched (click to mark Watching)"
                          : "Mark as Watched (Completed)"
                      }
                    >
                      <FontAwesomeIcon icon={isWatched ? faEye : faEyeSlash} />
                    </button>
                  </div>
                </div>

                {/* Direct 1-click Remove (×) button */}
                <button
                  type="button"
                  onClick={() => updateWatchlist(item, null)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-600 text-gray-400 hover:text-white flex items-center justify-center text-xs shrink-0 transition"
                  title="Remove from Watch List"
                  aria-label={`Remove ${item.title} from Watch List`}
                >
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </MemberLayout>
  );
}
