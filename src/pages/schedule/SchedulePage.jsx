import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell, faCheck, faPlay } from "@fortawesome/free-solid-svg-icons";
import getSchedInfo from "@/src/utils/getScheduleInfo.utils";
import BouncingLoader from "@/src/components/ui/bouncingloader/Bouncingloader";
import Qtip from "@/src/components/qtip/Qtip";
import {
  getEpisodeReminders,
  toggleEpisodeReminder,
} from "@/src/utils/reminders.utils";
import { updatePageSeo } from "@/src/utils/seo.utils";

function formatRelativeAirBadge(airingTimestamp, nowMs) {
  if (!airingTimestamp) return null;
  const diff = airingTimestamp * 1000 - nowMs;
  if (Math.abs(diff) <= 15 * 60 * 1000) {
    return { text: "NOW", tone: "now" };
  }
  if (diff > 0) {
    const totalMin = Math.floor(diff / 60000);
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    const days = Math.floor(hrs / 24);
    if (days > 0) return { text: `in ${days}d ${hrs % 24}h`, tone: "soon" };
    if (hrs > 0) return { text: `in ${hrs}h ${mins}m`, tone: "soon" };
    return { text: `in ${Math.max(1, mins)}m`, tone: "soon" };
  }
  return { text: "Aired", tone: "aired" };
}

function buildWeekDays() {
  const days = [];
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    days.push({
      fulldate: `${year}-${month}-${day}`,
      isToday: i === 0,
      dayNum: day,
      monthUpper: d
        .toLocaleDateString("default", { month: "short" })
        .toUpperCase(),
      weekdayUpper: d
        .toLocaleDateString("default", { weekday: "short" })
        .toUpperCase(),
      fullLabel: d.toLocaleDateString("default", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    });
  }
  return days;
}

export default function SchedulePage() {
  const [days] = useState(() => buildWeekDays());
  const [activeDate, setActiveDate] = useState(() => buildWeekDays()[0].fulldate);
  const [audioFilter, setAudioFilter] = useState("all");
  const [scheduleByDate, setScheduleByDate] = useState({});
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [hoveredKey, setHoveredKey] = useState(null);
  const [reminderIds, setReminderIds] = useState(
    () => new Set(getEpisodeReminders().map((r) => String(r.id)))
  );
  const hoverTimeoutRef = useRef(null);

  const handleCardMouseEnter = (key) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredKey(key);
    }, 250);
  };

  const handleCardMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoveredKey(null);
  };

  useEffect(() => {
    updatePageSeo({
      title: "Anime Release Schedule & Countdown | Animenova",
      description:
        "Check upcoming anime episode release times in your local timezone on Animenova and set 1-tap episode reminders.",
      canonicalPath: "/schedule",
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const loadWeekCounts = async () => {
      try {
        const entries = await Promise.all(
          days.map(async (d) => [d.fulldate, await getSchedInfo(d.fulldate)])
        );
        if (active) {
          setScheduleByDate((prev) => ({
            ...Object.fromEntries(entries),
            ...prev,
          }));
        }
      } catch {
        // ignore count preload error
      }
    };
    loadWeekCounts();
    return () => {
      active = false;
    };
  }, [days]);

  useEffect(() => {
    let active = true;
    const loadActiveDay = async () => {
      setLoading(true);
      try {
        const enriched = await getSchedInfo(activeDate, { enrich: true });
        if (active) {
          setScheduleByDate((prev) => ({
            ...prev,
            [activeDate]: enriched,
          }));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadActiveDay();
    return () => {
      active = false;
    };
  }, [activeDate]);

  const activeDayObj =
    days.find((d) => d.fulldate === activeDate) || days[0];

  const filteredItems = useMemo(() => {
    const list = scheduleByDate[activeDate] || [];
    if (audioFilter === "sub") return list.filter((i) => i.hasSub !== false);
    if (audioFilter === "dub") return list.filter((i) => i.hasDub);
    return list;
  }, [scheduleByDate, activeDate, audioFilter]);

  // Group items sharing the same time slot under one timeline dot
  const groupedSlots = useMemo(() => {
    const groups = [];
    const map = new Map();
    filteredItems.forEach((item) => {
      const key = `${item.time12 || item.time || "TBA"}|${item.ampm || ""}`;
      if (!map.has(key)) {
        const entry = {
          time12: item.time12 || item.time || "TBA",
          ampm: item.ampm || "",
          items: [],
        };
        map.set(key, entry);
        groups.push(entry);
      }
      map.get(key).items.push(item);
    });
    return groups;
  }, [filteredItems]);

  return (
    <div className="min-h-[85vh] max-w-[1200px] mx-auto w-full px-6 pt-[100px] pb-16 text-white max-[600px]:px-4 max-[600px]:pt-[80px]">
      {/* Header + Live Clock */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white max-[500px]:text-2xl">
            Weekly Schedule
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {days[0].fullLabel} – {days[days.length - 1].fullLabel} · your timezone
          </p>
        </div>
        <div className="text-right max-[500px]:text-left">
          <p className="text-[11px] uppercase tracking-widest text-gray-400 font-semibold">
            Your Time
          </p>
          <p
            style={{ fontFamily: '"Bebas Neue", Inter, sans-serif' }}
            className="text-3xl sm:text-4xl leading-none tracking-wide text-[#ffe0a6] tabular-nums"
          >
            {now.toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
            })}
          </p>
        </div>
      </div>

      {/* 7-Day Selector Bar (Anikoto bold condensed weekday strip) */}
      <div className="grid grid-cols-7 border-b border-white/10 mb-6 max-[768px]:grid-cols-4 max-[480px]:grid-cols-2">
        {days.map((d) => {
          const isActive = d.fulldate === activeDate;
          const epCount = (scheduleByDate[d.fulldate] || []).length;
          return (
            <button
              key={d.fulldate}
              type="button"
              onClick={() => setActiveDate(d.fulldate)}
              className={`relative py-3 px-2 flex flex-col items-center justify-center gap-0.5 transition border-b-2 ${
                isActive
                  ? "border-[#ffe0a6] bg-gradient-to-t from-[#ffe0a6]/10 to-transparent"
                  : "border-transparent hover:bg-white/[0.03]"
              }`}
            >
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  isActive ? "text-[#ffe0a6]" : "text-gray-500"
                }`}
              >
                {d.dayNum} {d.monthUpper}
                {d.isToday ? " · TODAY" : ""}
              </span>
              <span
                style={{ fontFamily: '"Bebas Neue", Inter, sans-serif' }}
                className={`text-[42px] sm:text-[50px] leading-none tracking-wide transition ${
                  isActive ? "text-white" : "text-[#4a4d66] group-hover:text-gray-300"
                }`}
              >
                {d.weekdayUpper}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  isActive ? "text-[#ffe0a6]/90" : "text-gray-500"
                }`}
              >
                {epCount} eps
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Pills + Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-2">
          {[
            { key: "all", label: "All" },
            { key: "sub", label: "Sub" },
            { key: "dub", label: "Dub" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setAudioFilter(tab.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                audioFilter === tab.key
                  ? "bg-[#ffe0a6] text-black"
                  : "bg-[#2B2A3C] text-gray-300 hover:bg-[#373646]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-gray-400">
          {activeDayObj.fullLabel} ·{" "}
          <span className="text-white font-semibold">
            {filteredItems.length} episodes
          </span>
        </p>
      </div>

      {/* Timeline + Vertical Card List */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <BouncingLoader />
        </div>
      ) : groupedSlots.length === 0 ? (
        <div className="bg-[#2B2A3C] rounded-xl p-12 text-center text-gray-300">
          No scheduled episodes found for this filter.
        </div>
      ) : (
        <div className="relative flex flex-col gap-6">
          {/* Continuous Vertical Timeline Line */}
          <span
            aria-hidden="true"
            className="hidden min-[601px]:block absolute left-[85px] top-5 bottom-5 w-[2px] bg-gradient-to-b from-[#ffe0a6]/80 via-[#ffe0a6]/45 to-[#ffe0a6]/15 pointer-events-none"
          />
          {groupedSlots.map((slot, slotIdx) => (
            <div
              key={`${slot.time12}-${slotIdx}`}
              className="flex gap-5 max-[600px]:flex-col max-[600px]:gap-2"
            >
              {/* Left Timeline Gutter */}
              <div className="w-[92px] shrink-0 flex items-start justify-end gap-3 pt-4 relative max-[600px]:w-full max-[600px]:justify-start max-[600px]:pt-0">
                <div className="text-right leading-tight max-[600px]:flex max-[600px]:items-baseline max-[600px]:gap-1.5">
                  <div className="text-base font-bold text-white tabular-nums">
                    {slot.time12}
                  </div>
                  {slot.ampm && (
                    <div className="text-[11px] font-semibold text-gray-400">
                      {slot.ampm}
                    </div>
                  )}
                </div>
                <div className="relative flex flex-col items-center max-[600px]:hidden">
                  <span className="w-3 h-3 rounded-full bg-[#ffe0a6] shadow-[0_0_10px_#ffe0a6] mt-1 z-10 ring-4 ring-[#201f31]" />
                </div>
              </div>

              {/* Right Card Column */}
              <div className="flex-1 flex flex-col gap-3 min-w-0">
                {slot.items.map((item, idx) => {
                  const cardKey = `${slotIdx}-${item.id}-${idx}`;
                  return (
                  <div
                    key={cardKey}
                    onMouseEnter={() => handleCardMouseEnter(cardKey)}
                    onMouseLeave={handleCardMouseLeave}
                    className="relative bg-[#2B2A3C] hover:bg-[#323146] border border-white/10 rounded-xl p-4 flex gap-4 items-start transition max-[540px]:flex-col"
                  >
                    {hoveredKey === cardKey && window.innerWidth > 1024 && (
                      <div className="absolute left-[86px] top-2 z-[100000]">
                        <Qtip id={item.id} />
                      </div>
                    )}
                    <Link to={`/detail/${item.id}`} className="shrink-0">
                      {item.poster ? (
                        <img
                          src={item.poster}
                          alt={item.title}
                          className="w-[70px] h-[95px] object-cover rounded-lg bg-[#191826]"
                        />
                      ) : (
                        <div className="w-[70px] h-[95px] rounded-lg bg-[#191826] border border-white/10 flex flex-col items-center justify-center text-center px-1">
                          <span className="text-[10px] font-bold text-[#ffe0a6]">
                            EP {item.episode_no}
                          </span>
                          <span className="text-[10px] text-gray-400 mt-0.5">
                            {slot.time12}
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          to={`/detail/${item.id}`}
                          className="font-bold text-base text-white hover:text-[#ffe0a6] transition line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {(() => {
                            const badge = formatRelativeAirBadge(
                              item.airingTimestamp,
                              now.getTime()
                            );
                            if (!badge) return null;
                            return (
                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                  badge.tone === "now"
                                    ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300 animate-pulse"
                                    : badge.tone === "soon"
                                    ? "bg-[#ffdd95]/15 border-[#ffdd95]/35 text-[#ffdd95]"
                                    : "bg-white/5 border-white/10 text-gray-400"
                                }`}
                              >
                                {badge.text}
                              </span>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => {
                              const { list } = toggleEpisodeReminder({
                                id: item.id,
                                title: item.title,
                                episode_no: item.episode_no,
                                airTime: `${slot.time12} ${slot.ampm}`.trim(),
                              });
                              setReminderIds(
                                new Set(list.map((r) => String(r.id)))
                              );
                            }}
                            className={`text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 border transition ${
                              reminderIds.has(String(item.id))
                                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                                : "bg-[#201F31] border-white/10 text-gray-300 hover:border-[#ffe0a6]/40 hover:text-[#ffe0a6]"
                            }`}
                            title="Toggle episode reminder"
                          >
                            <FontAwesomeIcon
                              icon={
                                reminderIds.has(String(item.id))
                                  ? faCheck
                                  : faBell
                              }
                              className="text-[10px]"
                            />
                            <span>
                              {reminderIds.has(String(item.id))
                                ? "Reminded"
                                : "Remind"}
                            </span>
                          </button>
                          <Link
                            to={`/watch/${item.id}`}
                            className="shrink-0 bg-[#201F31] hover:bg-[#ffe0a6] text-[#ffe0a6] hover:text-black text-xs font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition"
                          >
                            <FontAwesomeIcon icon={faPlay} className="text-[10px]" />
                            Watch
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        {item.hasSub && (
                          <span className="bg-[#B0E3AF] text-black font-bold px-1.5 py-0.5 rounded text-[11px]">
                            SUB
                          </span>
                        )}
                        {item.hasDub && (
                          <span className="bg-[#B9E7FF] text-black font-bold px-1.5 py-0.5 rounded text-[11px]">
                            DUB
                          </span>
                        )}
                        <span className="text-[#ffe0a6] font-semibold">
                          Episode {item.episode_no}
                        </span>
                      </div>

                      {item.description && (
                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {item.genres?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.genres.slice(0, 5).map((g) => (
                            <Link
                              key={g}
                              to={`/genre/${g.split(" ").join("-")}`}
                              className="text-[11px] bg-[#201F31] hover:text-[#ffe0a6] text-gray-300 px-2.5 py-0.5 rounded-full transition"
                            >
                              {g}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
