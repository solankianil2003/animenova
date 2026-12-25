/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faShareNodes, faTrophy } from "@fortawesome/free-solid-svg-icons";

export default function TopFiveCard({ username, watchlist = [], ratings = {} }) {
  const [copied, setCopied] = useState(false);

  const topFive = useMemo(() => {
    const scored = watchlist.map((item) => ({
      ...item,
      userScore: Number(ratings?.[String(item.data_id)] || ratings?.[String(item.id)] || 0),
    }));
    scored.sort((a, b) => b.userScore - a.userScore);
    return scored.slice(0, 5);
  }, [watchlist, ratings]);

  if (topFive.length === 0) return null;

  const handleShareTopFive = async () => {
    const lines = topFive.map(
      (item, idx) =>
        `${idx + 1}. ${item.title}${item.userScore ? ` (★ ${item.userScore}/10)` : ""}`
    );
    const text = `${username}'s Top ${topFive.length} Anime on Animenova:\n${lines.join(
      "\n"
    )}\nWatch free at ${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#161826] to-[#11121c] border border-[#ffe0a6]/25 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FontAwesomeIcon icon={faTrophy} className="text-[#ffe0a6]" />
          <h3 className="text-sm font-bold text-white">
            {username}&apos;s Top {topFive.length} Anime
          </h3>
        </div>
        <button
          type="button"
          onClick={handleShareTopFive}
          className="px-3 py-1.5 rounded-lg bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold flex items-center gap-1.5 transition"
        >
          <FontAwesomeIcon icon={copied ? faCheck : faShareNodes} />
          <span>{copied ? "Copied!" : "Share Top 5"}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {topFive.map((item, idx) => (
          <Link
            key={item.id}
            to={`/detail/${item.id}`}
            className="group relative bg-[#0c0d14] border border-white/10 hover:border-[#ffe0a6]/60 rounded-lg overflow-hidden flex flex-col transition"
          >
            <span className="absolute top-1.5 left-1.5 z-10 w-6 h-6 rounded-md bg-[#ffe0a6] text-black font-extrabold text-xs flex items-center justify-center shadow">
              #{idx + 1}
            </span>
            <div className="aspect-[3/4] overflow-hidden bg-[#191826]">
              <img
                src={item.poster || "/404.png"}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition"
              />
            </div>
            <div className="p-2">
              <p className="text-[11px] font-semibold text-white line-clamp-1 group-hover:text-[#ffe0a6]">
                {item.title}
              </p>
              {item.userScore > 0 && (
                <p className="text-[10px] text-[#ffe0a6] font-bold mt-0.5">
                  ★ {item.userScore}/10
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
