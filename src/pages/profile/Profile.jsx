import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faBookmark,
  faCheck,
  faCheckCircle,
  faCopy,
  faDownload,
  faExclamationTriangle,
  faKey,
  faPlay,
  faStar,
  faSyncAlt,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { WATCHLIST_STATUSES } from "@/src/utils/watchlist.utils";
import CategoryCard from "@/src/components/categorycard/CategoryCard";
import MemberLayout from "@/src/components/member/MemberLayout";

const DEFAULT_SETTINGS = {
  watchlistVisibility: "Everyone",
  watchingVisibility: "Friends",
  showContinueOnHome: true,
  animeNameLang: "English",
  autoSelectLang: "Sub & Dub",
  episodeNotifs: "Sub & Dub",
  communityNotifs: true,
  autoPlay: true,
  autoNext: true,
  autoLoadComments: true,
  skipSeconds: 5,
  autoSkipIntroOutro: true,
};

export default function Profile() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get("tab") || "profile";
  const { toggleLanguage } = useLanguage();

  const {
    user,
    watchlist,
    ratings,
    notifications,
    updateProfile,
    markNotificationsRead,
  } = useAuth();

  // Profile form state
  const [listTab, setListTab] = useState("all");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [malUsername, setMalUsername] = useState("");
  const [anilistUsername, setAnilistUsername] = useState("");
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");
  const [saving, setSaving] = useState(false);

  // Sub-tab states for Friends, Notifications, Import, Settings
  const [friendsTab, setFriendsTab] = useState("friends");
  const [notifTab, setNotifTab] = useState("anime");
  const [importTab, setImportTab] = useState("import");
  const [importUsername, setImportUsername] = useState("");
  const [importSource, setImportSource] = useState("mal");
  const [importMode, setImportMode] = useState("merge");
  const [importMsg, setImportMsg] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsMsg, setSettingsMsg] = useState("");
  const [continueList, setContinueList] = useState([]);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setBio(user.bio || "");
      setAvatar(user.avatar || "");
      setMalUsername(user.malUsername || "");
      setAnilistUsername(user.anilistUsername || "");
      setSettings({ ...DEFAULT_SETTINGS, ...(user.settings || {}) });
    }
    try {
      const cw = JSON.parse(localStorage.getItem("continueWatching") || "[]");
      setContinueList(Array.isArray(cw) ? cw : []);
    } catch {
      setContinueList([]);
    }
  }, [user]);

  const ratingEntries = useMemo(() => Object.entries(ratings || {}), [ratings]);
  const avgScore = useMemo(() => {
    if (ratingEntries.length === 0) return "—";
    const sum = ratingEntries.reduce((acc, [, v]) => acc + Number(v || 0), 0);
    return (sum / ratingEntries.length).toFixed(1);
  }, [ratingEntries]);

  const filteredWatchlist = useMemo(() => {
    if (listTab === "all") return watchlist;
    return watchlist.filter((item) => item.listStatus === listTab);
  }, [watchlist, listTab]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg("");
    setSaveErr("");
    try {
      await updateProfile({
        username,
        bio,
        avatar,
        malUsername,
        anilistUsername,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setSaveMsg("Profile updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordFields(false);
    } catch (err) {
      setSaveErr(err?.response?.data?.error || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSettingsMsg("");
    try {
      await updateProfile({ settings });
      toggleLanguage(settings.animeNameLang === "Japanese" ? "JP" : "EN");
      localStorage.setItem("autoPlay", JSON.stringify(settings.autoPlay));
      localStorage.setItem("autoNext", JSON.stringify(settings.autoNext));
      localStorage.setItem(
        "autoSkipIntro",
        JSON.stringify(settings.autoSkipIntroOutro)
      );
      setSettingsMsg("Settings updated successfully!");
    } finally {
      setSaving(false);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importUsername.trim()) {
      setImportMsg("Please enter your MAL or AniList username.");
      return;
    }
    if (importSource === "mal") {
      await updateProfile({ malUsername: importUsername.trim() });
    } else {
      await updateProfile({ anilistUsername: importUsername.trim() });
    }
    setImportMsg(
      `Import queued from ${
        importSource === "mal" ? "MyAnimeList" : "AniList"
      } (${importUsername.trim()}, mode: ${importMode}).`
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(watchlist, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${user?.username || "animenova"}-watchlist.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const publicProfileUrl = `${window.location.origin}/profile?tab=public`;

  const handleCopyPublic = async () => {
    try {
      await navigator.clipboard.writeText(publicProfileUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const watchingCount = watchlist.filter(
    (i) => i.listStatus === "watching"
  ).length;
  const completedCount = watchlist.filter(
    (i) => i.listStatus === "completed"
  ).length;

  const rowLabelCls = "text-xs text-gray-400 font-medium pt-2";
  const inputCls =
    "w-full bg-[#0c0d14] border border-white/10 focus:border-[#ffe0a6] rounded-lg px-3.5 py-2 text-xs text-white outline-none transition";

  return (
    <MemberLayout activeKey={activeSection}>
      {/* 1. PROFILE TAB */}
      {activeSection === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-[#141622] border border-white/10 rounded-xl p-6 flex flex-col gap-4"
        >
          {saveMsg && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs px-3 py-2 rounded-lg">
              {saveMsg}
            </div>
          )}
          {saveErr && (
            <div className="bg-red-500/15 border border-red-500/30 text-red-300 text-xs px-3 py-2 rounded-lg">
              {saveErr}
            </div>
          )}

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Join date</label>
            <input
              type="text"
              readOnly
              value={
                user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Recent"
              }
              className="w-full bg-[#0c0d14]/70 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-gray-400 outline-none cursor-default"
            />
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Email address</label>
            <input
              type="text"
              readOnly
              value={user?.email || ""}
              className="w-full bg-[#0c0d14]/70 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-gray-400 outline-none cursor-default"
            />
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={2}
              maxLength={24}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Bio</label>
            <div>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                placeholder="A short intro on your public profile..."
                className={inputCls}
              />
              <div className="flex items-center justify-between text-[11px] text-gray-500 mt-1">
                <span>Shown on your public profile. Plain text only.</span>
                <span>{bio.length} / 200</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>MyAnimeList</label>
            <div>
              <input
                type="text"
                value={malUsername}
                onChange={(e) => setMalUsername(e.target.value)}
                placeholder="MAL username"
                className={inputCls}
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Public link on your profile → myanimelist.net/profile/
                {malUsername || "..."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>AniList</label>
            <div>
              <input
                type="text"
                value={anilistUsername}
                onChange={(e) => setAnilistUsername(e.target.value)}
                placeholder="AniList username"
                className={inputCls}
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Public link on your profile → anilist.co/user/
                {anilistUsername || "..."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Avatar URL</label>
            <input
              type="url"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://... (optional)"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className={rowLabelCls}>Public profile</label>
            <div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={publicProfileUrl}
                  className="flex-1 bg-[#0c0d14]/70 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-gray-300 outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyPublic}
                  className="bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition"
                >
                  <FontAwesomeIcon icon={copiedLink ? faCheck : faCopy} />
                  <span>{copiedLink ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Share this link so others can open your public profile.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-center max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <label className="text-xs text-gray-400 font-medium">Privacy</label>
            <p className="text-xs text-gray-400">
              Who can see your watchlist and what you&apos;re watching is under{" "}
              <button
                type="button"
                onClick={() => setSearchParams({ tab: "settings" })}
                className="text-[#ffe0a6] hover:underline font-semibold"
              >
                Settings → Privacy
              </button>
              .
            </p>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
            <div />
            <div>
              <button
                type="button"
                onClick={() => setShowPasswordFields((prev) => !prev)}
                className="text-xs text-gray-400 hover:text-[#ffe0a6] flex items-center gap-1.5 transition"
              >
                <FontAwesomeIcon icon={faKey} className="text-[11px]" />
                <span>Change password</span>
              </button>

              {showPasswordFields && (
                <div className="grid grid-cols-2 gap-3 mt-3 max-[540px]:grid-cols-1">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className={inputCls}
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className={inputCls}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 pt-2 max-[640px]:grid-cols-1">
            <div />
            <div>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] disabled:opacity-60 text-black font-bold text-xs px-6 py-2.5 rounded-lg transition"
              >
                {saving ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 2. PUBLIC PROFILE TAB */}
      {activeSection === "public" && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-6 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
            {[
              { label: "Total Saved", value: watchlist.length, icon: faBookmark },
              { label: "Watching", value: watchingCount, icon: faPlay },
              { label: "Completed", value: completedCount, icon: faCheckCircle },
              {
                label: `Avg Rating (${ratingEntries.length} rated)`,
                value: avgScore === "—" ? "—" : `★ ${avgScore}`,
                icon: faStar,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#141622] border border-white/10 rounded-xl px-4 py-3.5 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#ffe0a6]/15 text-[#ffe0a6] flex items-center justify-center shrink-0">
                  <FontAwesomeIcon icon={stat.icon} />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-[11px] text-gray-400">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-[#ffe0a6]">
              @{user?.username}&apos;s Public Watch List
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setListTab("all")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  listTab === "all"
                    ? "bg-[#ffe0a6] text-black"
                    : "bg-[#141622] text-gray-300"
                }`}
              >
                All ({watchlist.length})
              </button>
              {WATCHLIST_STATUSES.map((st) => {
                const count = watchlist.filter(
                  (i) => i.listStatus === st.key
                ).length;
                return (
                  <button
                    key={st.key}
                    onClick={() => setListTab(st.key)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      listTab === st.key
                        ? "bg-[#ffe0a6] text-black"
                        : "bg-[#141622] text-gray-300"
                    }`}
                  >
                    {st.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredWatchlist.length === 0 ? (
            <div className="bg-[#141622] border border-white/10 rounded-xl p-8 text-center text-sm text-gray-400">
              No anime in this category yet.{" "}
              <Link to="/home" className="text-[#ffe0a6] hover:underline">
                Browse Anime →
              </Link>
            </div>
          ) : (
            <CategoryCard
              label=""
              data={filteredWatchlist}
              showViewMore={false}
            />
          )}
        </>
      )}

      {/* 3. FRIENDS TAB (exact anikoto.cz/member/friends) */}
      {activeSection === "friends" && (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-bold text-white mb-4">Friends</h2>
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { key: "friends", label: "Friends (0)" },
              { key: "received", label: "Received (0)" },
              { key: "sent", label: "Sent (0)" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFriendsTab(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  friendsTab === tab.key
                    ? "border-[#ffe0a6] bg-[#ffe0a6]/10 text-[#ffe0a6]"
                    : "border-white/10 bg-[#0c0d14] text-gray-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 py-4">No friends yet.</p>
        </div>
      )}

      {/* 4. CONTINUE WATCHING TAB */}
      {activeSection === "continue" && (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-6">
          {continueList.length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">
              No continue watching history yet.
            </p>
          ) : (
            <div className="grid grid-cols-5 gap-3.5 max-[1100px]:grid-cols-3 max-[540px]:grid-cols-2">
              {continueList.map((item, idx) => (
                <Link
                  key={`${item.id}-${idx}`}
                  to={`/watch/${item.id}?ep=${item.episodeId}`}
                  className="flex flex-col gap-2 group"
                >
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#0c0d14] border border-white/10 group-hover:border-[#ffe0a6]/60 transition">
                    <img
                      src={item.poster || "/404.png"}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute bottom-2 left-2 bg-[#ffe0a6] text-black text-[10px] font-bold px-2 py-0.5 rounded">
                      EP {item.episodeNum || 1}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white group-hover:text-[#ffe0a6] line-clamp-2">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. NOTIFICATIONS TAB (exact anikoto.cz/member/notifications) */}
      {activeSection === "notifications" && (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 mb-5">
            <div className="flex items-center gap-5 text-xs font-semibold">
              {[
                { key: "anime", label: "Anime" },
                { key: "community", label: "Community" },
                { key: "friends", label: "Friends" },
                { key: "system", label: "System" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setNotifTab(t.key)}
                  className={`pb-2 -mb-[13px] border-b-2 transition ${
                    notifTab === t.key
                      ? "text-[#ffe0a6] border-[#ffe0a6] font-bold"
                      : "text-gray-400 border-transparent hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={markNotificationsRead}
              className="bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 text-xs font-semibold px-3.5 py-1.5 rounded-full transition"
            >
              Mark all read
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
              <FontAwesomeIcon
                icon={faBell}
                className="text-3xl text-gray-500 mb-1"
              />
              <p className="text-sm font-bold text-white">No notifications</p>
              <p className="text-xs text-gray-400">You are all caught up.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border ${
                    n.read
                      ? "bg-[#0c0d14] border-white/5"
                      : "bg-[#201F31] border-[#ffe0a6]/30"
                  }`}
                >
                  <p className="text-sm font-bold text-white">{n.title}</p>
                  <p className="text-xs text-gray-400 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. SETTINGS TAB (exact anikoto.cz/member/users/settings) */}
      {activeSection === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-[#141622] border border-white/10 rounded-xl p-6 flex flex-col gap-5"
        >
          <h2 className="text-lg font-bold text-white">Privacy</h2>
          {settingsMsg && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs px-3 py-2 rounded-lg">
              {settingsMsg}
            </div>
          )}

          {[
            {
              label: "Who can see your watchlist",
              key: "watchlistVisibility",
              options: ["Everyone", "Friends", "Nobody"],
              help: "Controls who can view your saved anime lists on your public profile.",
            },
            {
              label: "Who can see what you're watching",
              key: "watchingVisibility",
              options: ["Everyone", "Friends", "Nobody"],
              help: "Controls visibility of your active watching status.",
            },
          ].map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-start max-[700px]:grid-cols-1 max-[700px]:gap-1.5"
            >
              <label className="text-xs text-gray-300 font-medium">
                {row.label}
              </label>
              <div>
                <div className="flex flex-wrap gap-5 text-xs">
                  {row.options.map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2 cursor-pointer text-gray-200"
                    >
                      <input
                        type="radio"
                        name={row.key}
                        checked={settings[row.key] === opt}
                        onChange={() =>
                          setSettings((s) => ({ ...s, [row.key]: opt }))
                        }
                        className="accent-[#ffe0a6]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">{row.help}</p>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-center max-[700px]:grid-cols-1 max-[700px]:gap-1.5">
            <label className="text-xs text-gray-300 font-medium">
              Show continue watching in home page
            </label>
            <input
              type="checkbox"
              checked={settings.showContinueOnHome}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  showContinueOnHome: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-[#ffe0a6] cursor-pointer"
            />
          </div>

          {[
            {
              label: "Language for anime name",
              key: "animeNameLang",
              options: ["English", "Japanese"],
            },
            {
              label: "Auto select language",
              key: "autoSelectLang",
              options: ["Sub & Dub", "Only Sub", "Only Dub"],
              help: "Preferred audio track when opening episodes.",
            },
            {
              label: "Episode notifications",
              key: "episodeNotifs",
              options: ["Sub & Dub", "Only Sub", "Only Dub"],
              help: "Receive notifications for new episodes in your preferred language.",
            },
          ].map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-start max-[700px]:grid-cols-1 max-[700px]:gap-1.5"
            >
              <label className="text-xs text-gray-300 font-medium">
                {row.label}
              </label>
              <div>
                <div className="flex flex-wrap gap-5 text-xs">
                  {row.options.map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2 cursor-pointer text-gray-200"
                    >
                      <input
                        type="radio"
                        name={row.key}
                        checked={settings[row.key] === opt}
                        onChange={() =>
                          setSettings((s) => ({ ...s, [row.key]: opt }))
                        }
                        className="accent-[#ffe0a6]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {row.help && (
                  <p className="text-[11px] text-gray-500 mt-1">{row.help}</p>
                )}
              </div>
            </div>
          ))}

          {[
            {
              label: "Community comment notifications",
              key: "communityNotifs",
              help: "Notify when someone replies to your comments.",
            },
            { label: "Auto play", key: "autoPlay" },
            { label: "Auto next", key: "autoNext" },
            { label: "Auto load comments", key: "autoLoadComments" },
          ].map((toggle) => (
            <div
              key={toggle.key}
              className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-start max-[700px]:grid-cols-1 max-[700px]:gap-1.5"
            >
              <label className="text-xs text-gray-300 font-medium">
                {toggle.label}
              </label>
              <div>
                <input
                  type="checkbox"
                  checked={Boolean(settings[toggle.key])}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      [toggle.key]: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#ffe0a6] cursor-pointer"
                />
                {toggle.help && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {toggle.help}
                  </p>
                )}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-start max-[700px]:grid-cols-1 max-[700px]:gap-1.5">
            <label className="text-xs text-gray-300 font-medium pt-1.5">
              Skip seconds
            </label>
            <div>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.skipSeconds}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    skipSeconds: Number(e.target.value) || 5,
                  }))
                }
                className="w-24 bg-[#0c0d14] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#ffe0a6]"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Seek forward/backward seconds when pressing J or L key.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 items-start max-[700px]:grid-cols-1 max-[700px]:gap-1.5">
            <label className="text-xs text-gray-300 font-medium">
              Auto skip intro, outro
            </label>
            <div>
              <input
                type="checkbox"
                checked={Boolean(settings.autoSkipIntroOutro)}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    autoSkipIntroOutro: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-[#ffe0a6] cursor-pointer"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Automatically skip opening and ending sequences when available.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[240px,minmax(0,1fr)] gap-4 pt-2 max-[700px]:grid-cols-1">
            <div />
            <div>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-6 py-2.5 rounded-lg transition"
              >
                {saving ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 7. IMPORT TAB (exact anikoto.cz/member/mal) */}
      {activeSection === "import" && (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-6">
          <div className="flex items-center gap-6 border-b border-white/10 pb-3 mb-5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setImportTab("import")}
              className={`pb-2 -mb-[13px] border-b-2 transition ${
                importTab === "import"
                  ? "text-[#ffe0a6] border-[#ffe0a6] font-bold"
                  : "text-gray-400 border-transparent hover:text-white"
              }`}
            >
              Import
            </button>
            <button
              type="button"
              onClick={() => setImportTab("export")}
              className={`pb-2 -mb-[13px] border-b-2 transition ${
                importTab === "export"
                  ? "text-[#ffe0a6] border-[#ffe0a6] font-bold"
                  : "text-gray-400 border-transparent hover:text-white"
              }`}
            >
              Export
            </button>
          </div>

          {importTab === "import" ? (
            <form onSubmit={handleImportSubmit} className="flex flex-col gap-5">
              <div className="bg-[#0c0d14] border border-white/10 rounded-xl p-4 text-xs text-gray-400 space-y-1">
                <p>
                  • Make sure your MyAnimeList or AniList anime list is set to{" "}
                  <span className="text-white font-semibold">Public</span>.
                </p>
                <p>
                  • Titles unavailable in our catalog are automatically skipped.
                </p>
              </div>

              {importMsg && (
                <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs px-3 py-2 rounded-lg">
                  {importMsg}
                </div>
              )}

              <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-center max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
                <label className="text-xs text-gray-300 font-medium">
                  {importSource === "mal" ? "MAL username" : "AniList username"}
                </label>
                <input
                  type="text"
                  value={importUsername}
                  onChange={(e) => setImportUsername(e.target.value)}
                  placeholder={
                    importSource === "mal"
                      ? "MyAnimeList username"
                      : "AniList username"
                  }
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-center max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
                <label className="text-xs text-gray-300 font-medium">
                  Import From
                </label>
                <div className="flex gap-5 text-xs">
                  {[
                    { key: "mal", label: "Mal" },
                    { key: "anilist", label: "Anilist" },
                  ].map((src) => (
                    <label
                      key={src.key}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="importSource"
                        checked={importSource === src.key}
                        onChange={() => setImportSource(src.key)}
                        className="accent-[#ffe0a6]"
                      />
                      <span>{src.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-[160px,minmax(0,1fr)] gap-4 items-start max-[640px]:grid-cols-1 max-[640px]:gap-1.5">
                <label className="text-xs text-gray-300 font-medium pt-0.5">
                  Import mode
                </label>
                <div>
                  <div className="flex gap-5 text-xs">
                    {[
                      { key: "merge", label: "Merge" },
                      { key: "replace", label: "Replace" },
                    ].map((m) => (
                      <label
                        key={m.key}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === m.key}
                          onChange={() => setImportMode(m.key)}
                          className="accent-[#ffe0a6]"
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Merge adds missing entries; Replace overwrites matching
                    entries.
                  </p>
                </div>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="submit"
                  className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-8 py-2.5 rounded-lg transition"
                >
                  Import
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col items-start gap-4">
              <p className="text-xs text-gray-400">
                Download your current Animenova Watch List ({watchlist.length}{" "}
                anime) as a JSON file.
              </p>
              <button
                type="button"
                onClick={handleExportJson}
                className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-5 py-2.5 rounded-lg flex items-center gap-2 transition"
              >
                <FontAwesomeIcon icon={faDownload} />
                <span>Export JSON</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 8. ANILIST SYNC TAB (exact anikoto.cz/member/anilist) */}
      {activeSection === "anilist" && (
        <div className="bg-[#141622] border border-white/10 rounded-xl p-6 flex flex-col gap-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FontAwesomeIcon icon={faSyncAlt} className="text-[#ffe0a6]" />
            <span>Sync</span>
          </h2>

          <div className="bg-[#0c0d14] border border-white/10 rounded-xl p-4 text-xs text-gray-300 space-y-2">
            <p className="font-semibold text-white">
              Connect your AniList account to keep your watch progress synced:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-gray-400">
              <li>
                Link your AniList username below to associate it with your
                Animenova profile.
              </li>
              <li>
                Completed episodes and status updates stay aligned with your
                saved Watch List.
              </li>
              <li>Only titles with valid AniList IDs are synced.</li>
            </ul>
          </div>

          <div className="bg-amber-500/10 border-l-4 border-amber-500 rounded-r-xl p-4 text-xs">
            <p className="font-bold text-amber-400 flex items-center gap-2 uppercase tracking-wide">
              <FontAwesomeIcon icon={faExclamationTriangle} />
              AniList Sync Status
            </p>
            <p className="text-gray-300 mt-1">
              Enter your AniList username below to link and sync your profile.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 max-w-md">
            <input
              type="text"
              value={anilistUsername}
              onChange={(e) => setAnilistUsername(e.target.value)}
              placeholder="Enter AniList username..."
              className={`flex-1 ${inputCls}`}
            />
            <button
              type="button"
              onClick={async () => {
                await updateProfile({ anilistUsername });
                setSaveMsg(
                  anilistUsername
                    ? `AniList account "${anilistUsername}" synced!`
                    : "AniList username cleared."
                );
              }}
              className="bg-[#ffe0a6] hover:bg-[#ffd27d] text-black font-bold text-xs px-5 py-2 rounded-lg shrink-0 transition"
            >
              Sync AniList
            </button>
          </div>
          {saveMsg && (
            <p className="text-xs text-emerald-300 font-semibold">{saveMsg}</p>
          )}
        </div>
      )}
    </MemberLayout>
  );
}
