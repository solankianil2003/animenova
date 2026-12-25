import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlay, faXmark } from "@fortawesome/free-solid-svg-icons";

export default function ResumePill() {
  const [latest, setLatest] = useState(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem("animenova_resume_dismissed") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem("continueWatching") || "[]");
      if (Array.isArray(list) && list.length > 0) {
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setLatest(list[0]);
      }
    } catch {
      setLatest(null);
    }
  }, []);

  if (dismissed || !latest?.id || !latest?.episodeId) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[900] max-w-[290px] bg-[#141622]/95 backdrop-blur-md border border-[#ffe0a6]/40 rounded-2xl p-2.5 shadow-2xl flex items-center gap-2.5">
      <Link
        to={`/watch/${latest.id}?ep=${latest.episodeId}`}
        className="flex items-center gap-2.5 min-w-0 flex-1 group"
      >
        <img
          src={latest.poster || "/404.png"}
          alt={latest.title}
          className="w-9 h-12 rounded-lg object-cover shrink-0 border border-white/10"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffe0a6] flex items-center gap-1">
            <FontAwesomeIcon icon={faPlay} className="text-[9px]" />
            <span>Resume Ep {latest.episodeNum || 1}</span>
          </p>
          <p className="text-xs font-semibold text-white truncate group-hover:text-[#ffe0a6] transition">
            {latest.title}
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem("animenova_resume_dismissed", "1");
          } catch {
            // ignore
          }
        }}
        className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white flex items-center justify-center text-xs shrink-0 transition"
        aria-label="Dismiss resume pill"
      >
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </div>
  );
}
