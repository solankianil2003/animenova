import axios from "axios";
import {
  buildSlugId,
  fetchAnikotoSearchPool,
  fetchAnikotoSeries,
} from "./anikotoSeries.utils";
import { decodeHtmlEntities } from "./text.utils";

function formatLocalDate(timestampSec) {
  const d = new Date(timestampSec * 1000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLocalTime(timestampSec) {
  const d = new Date(timestampSec * 1000);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function to12HourParts(time24) {
  const [hStr = "0", mStr = "00"] = String(time24 || "00:00").split(":");
  const rawHours = parseInt(hStr, 10) || 0;
  const ampm = rawHours >= 12 ? "PM" : "AM";
  const hours12 = rawHours % 12 || 12;
  return {
    time12: `${hours12}:${mStr}`,
    ampm,
  };
}

export default async function getSchedInfo(date, { enrich = false } = {}) {
  try {
    const tzHours = String(-new Date().getTimezoneOffset() / 60);
    const [ajaxRes, pool] = await Promise.all([
      axios
        .get(
          `/anikoto-web/schedule?date=${encodeURIComponent(
            date
          )}&tz=${encodeURIComponent(tzHours)}`
        )
        .catch(() => null),
      fetchAnikotoSearchPool().catch(() => []),
    ]);

    const poolById = new Map(pool.map((item) => [String(item.id), item]));
    const ajaxItems = ajaxRes?.data?.data || [];

    if (ajaxItems.length > 0) {
      if (enrich) {
        const missingIds = ajaxItems
          .map((i) => String(i.id))
          .filter((id) => !poolById.has(id));
        if (missingIds.length > 0) {
          const seriesResults = await Promise.all(
            missingIds.map((id) => fetchAnikotoSeries(id).catch(() => null))
          );
          seriesResults.forEach((s) => {
            if (s?.anime?.id) {
              poolById.set(String(s.anime.id), s.anime);
            }
          });
        }
      }

      return ajaxItems.map((item) => {
        const meta = poolById.get(String(item.id));
        const fallbackTime = to12HourParts(item.time);
        return {
          id: buildSlugId(item),
          title: decodeHtmlEntities(item.title || "Unknown"),
          japanese_title: decodeHtmlEntities(
            item.japanese_title || item.title || "Unknown"
          ),
          poster: item.poster || meta?.poster || meta?.background_image || "",
          description: decodeHtmlEntities(
            item.description || meta?.description || ""
          ),
          genres:
            Array.isArray(item.genres) && item.genres.length > 0
              ? item.genres
              : meta?.terms_by_type?.genre || [],
          hasSub:
            typeof item.hasSub === "boolean"
              ? item.hasSub
              : meta
              ? Number(meta.is_sub) > 0
              : true,
          hasDub:
            typeof item.hasDub === "boolean"
              ? item.hasDub
              : meta
              ? Number(meta.is_dub) > 0
              : false,
          time: item.time || "N/A",
          time12: item.time12 || fallbackTime.time12,
          ampm: item.ampm || fallbackTime.ampm,
          airingTimestamp: item.airingTimestamp || 0,
          episode_no: item.episode_no || 1,
        };
      });
    }

    // Fallback to catalog timestamps if AJAX returned empty
    const rawItems = pool.filter((item) => item.next_air_schedule_time);
    const exactMatches = rawItems.filter(
      (item) => formatLocalDate(item.next_air_schedule_time) === date
    );
    const list = exactMatches.length > 0 ? exactMatches : rawItems;

    return list
      .sort((a, b) => a.next_air_schedule_time - b.next_air_schedule_time)
      .map((item) => {
        const time24 = formatLocalTime(item.next_air_schedule_time);
        const { time12, ampm } = to12HourParts(time24);
        return {
          id: buildSlugId(item),
          title: item.title || item.alternative || "Unknown",
          poster: item.poster || item.background_image || "",
          description: item.description || "",
          genres: item.terms_by_type?.genre || [],
          hasSub: Number(item.is_sub) > 0,
          hasDub: Number(item.is_dub) > 0,
          time: time24,
          time12,
          ampm,
          episode_no:
            item.next_air_ep || (item.is_sub ? Number(item.is_sub) + 1 : 1),
        };
      });
  } catch (error) {
    console.error("Error fetching Anikoto schedule:", error);
    return [];
  }
}
