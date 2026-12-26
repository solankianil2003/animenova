import { useEffect, useState } from "react";
import AnimeInfoLoader from "./AnimeInfo.loader";
import HomeLoader from "./Home.loader";
import CategoryLoader from "./Category.loader";
import AtoZLoader from "./AtoZ.loader";
import ProducerLoader from "./Producer.loader";
import CategoryCardLoader from "./CategoryCard.loader";
import BouncingLoader from "../ui/bouncingloader/Bouncingloader";

const ANIME_STATUS_LINES = [
  "Powering up to Over 9000...",
  "Domain Expansion: Loading Streams...",
  "Summoning from Soul Society...",
  "Charging Chakra & 1080p frames...",
  "Setting sail for the Grand Line...",
  "Plus Ultra! Almost ready...",
];

function FloatingAnimeBadge() {
  const [idx, setIdx] = useState(() =>
    Math.floor(Math.random() * ANIME_STATUS_LINES.length)
  );

  useEffect(() => {
    const id = setInterval(() => {
      setIdx((prev) => (prev + 1) % ANIME_STATUS_LINES.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#131420]/90 backdrop-blur-md border border-[#ffdd95]/25 shadow-[0_8px_28px_rgba(0,0,0,0.45)] pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div className="scale-[0.58] -m-2">
        <BouncingLoader />
      </div>
      <span className="text-xs font-medium text-[#ffdd95] tracking-wide">
        {ANIME_STATUS_LINES[idx]}
      </span>
    </div>
  );
}

const Loader = ({ type }) => {
  const renderSkeleton = () => {
    switch (type) {
      case "home":
        return <HomeLoader />;
      case "animeInfo":
        return <AnimeInfoLoader />;
      case "category":
        return <CategoryLoader />;
      case "categoryCard":
        return <CategoryCardLoader />;
      case "producer":
        return <ProducerLoader />;
      case "AtoZ":
        return <AtoZLoader />;
      default:
        return <CategoryCardLoader />;
    }
  };

  return (
    <>
      {renderSkeleton()}
      {type !== "categoryCard" && <FloatingAnimeBadge />}
    </>
  );
};

export default Loader;
