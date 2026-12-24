import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlay,
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import getSchedInfo from "../../utils/getScheduleInfo.utils";
import "./schedule.css";

const pad = (n) => String(n).padStart(2, "0");
const toKey = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Same strip as anikoto: 3 days before today + today + 3 days after
function buildDays() {
  const base = new Date();
  const list = [];
  for (let i = -3; i <= 3; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    list.push({
      fulldate: toKey(d),
      label: `${d.toLocaleDateString("en-US", { month: "short" })} ${d.getDate()}`,
      wday: d.toLocaleDateString("en-US", { weekday: "short" }),
    });
  }
  return list;
}

const Schedule = () => {
  const [days] = useState(buildDays);
  const todayKey = useMemo(() => toKey(new Date()), []);
  const [activeDate, setActiveDate] = useState(todayKey);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const cacheKey = `anikoto-schedule-v3-${activeDate}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (active) setItems(parsed);
            return;
          }
        }
        const data = await getSchedInfo(activeDate);
        const valid = Array.isArray(data) ? data : [];
        if (valid.length > 0) {
          localStorage.setItem(cacheKey, JSON.stringify(valid));
        }
        if (active) setItems(valid);
      } catch (err) {
        console.error("Error fetching schedule info:", err);
        if (active) setError(err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [activeDate]);

  useEffect(() => {
    setExpanded(false);
  }, [activeDate]);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isOld = (item) => {
    if (activeDate < todayKey) return true;
    if (activeDate > todayKey) return false;
    const [h = "0", m = "0"] = String(item.time || "00:00").split(":");
    return Number(h) * 60 + Number(m) < nowMinutes;
  };

  const moveDay = (step) => {
    const idx = days.findIndex((d) => d.fulldate === activeDate);
    const next = idx + step;
    if (next >= 0 && next < days.length) setActiveDate(days[next].fulldate);
  };

  const clock = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

  return (
    <div className="w-full mt-[50px] max-[480px]:mt-[36px]">
      <section id="schedule">
        <div className="head">
          <div className="title">
            Estimated Schedule{" "}
            <span className="now">
              - Now: <span className="timenow">{clock}</span>
            </span>
          </div>
          <div className="days">
            <div className="prev" onClick={() => moveDay(-1)}>
              <FontAwesomeIcon icon={faChevronLeft} />
            </div>
            <div className="items-wrap">
              <div className="items">
                {days.map((day) => (
                  <div
                    key={day.fulldate}
                    className={`day ${
                      day.fulldate === activeDate ? "active" : ""
                    }`}
                  >
                    <div
                      className="inner"
                      onClick={() => setActiveDate(day.fulldate)}
                    >
                      <div className="date">{day.label}</div>
                      <div className="wday">{day.wday}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="next" onClick={() => moveDay(1)}>
              <FontAwesomeIcon icon={faChevronRight} />
            </div>
          </div>
        </div>

        <div className={`body ${expanded ? "expand" : ""}`}>
          <div className="items">
            {loading ? (
              <div className="no-item">Loading...</div>
            ) : error ? (
              <div className="no-item">Something went wrong</div>
            ) : items.length === 0 ? (
              <div className="no-item">No data to display</div>
            ) : (
              items.map((item, idx) => (
                <Link
                  to={`/detail/${item.id}`}
                  key={`${item.id}-${idx}`}
                  className={`item ${isOld(item) ? "old" : ""}`}
                >
                  <div className="time">{item.time || "N/A"}</div>
                  <div className="ep">
                    <FontAwesomeIcon icon={faPlay} />
                    <span>Episode {item.episode_no || "N/A"}</span>
                  </div>
                  <div className="title">{item.title || "N/A"}</div>
                </Link>
              ))
            )}
          </div>
          {!loading && !error && items.length > 7 && (
            <div className="more" onClick={() => setExpanded((v) => !v)} />
          )}
        </div>
      </section>
    </div>
  );
};

export default Schedule;
