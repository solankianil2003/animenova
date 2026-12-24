import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/src/context/AuthContext";

export default function QuickRating({ animeId }) {
  const { user, ratings, updateRating, openAuthModal } = useAuth();
  const [hovered, setHovered] = useState(null);

  if (!animeId) return null;

  const rating = user ? ratings[String(animeId)] || null : null;

  const handleRate = async (score) => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    const next = rating === score ? null : score;
    await updateRating(String(animeId), next);
  };

  return (
    <div className="mt-2 w-full max-w-md bg-[#1a1a28] rounded-xl p-3 border border-white/10 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div>
          <p className="font-bold text-[#ffe0a6]">What do you think?</p>
          <p className="text-gray-400 text-[11px]">
            {user
              ? rating
                ? `Your rating: ${rating}/10`
                : "Rate this anime (1–10)"
              : "Sign in to rate this anime"}
          </p>
        </div>
        {rating && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ffe0a6]/15 text-[#ffe0a6] font-bold text-[11px]">
            <FontAwesomeIcon icon={faStar} className="text-[10px]" />
            <span>{rating}/10</span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-10 gap-1 w-full">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const active = (hovered || rating || 0) >= num;
          return (
            <button
              key={num}
              type="button"
              onMouseEnter={() => setHovered(num)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handleRate(num)}
              className={`h-8 sm:h-7 w-full rounded text-[11px] font-bold flex items-center justify-center transition ${
                active
                  ? "bg-[#ffe0a6] text-black"
                  : "bg-[#2B2A3C] text-gray-300 hover:bg-[#373646]"
              }`}
              title={`Rate ${num}/10`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}
