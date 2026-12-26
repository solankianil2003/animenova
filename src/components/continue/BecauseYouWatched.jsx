import { useEffect, useState } from "react";
import getAnimeInfo from "@/src/utils/getAnimeInfo.utils";
import CategoryCard from "../categorycard/CategoryCard";
import { useLanguage } from "@/src/context/LanguageContext";

export default function BecauseYouWatched() {
  const { language } = useLanguage();
  const [seedAnime, setSeedAnime] = useState(null);
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    try {
      const list = JSON.parse(localStorage.getItem("continueWatching") || "[]");
      if (!Array.isArray(list) || list.length === 0) return undefined;
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      const latest = list[0];
      if (!latest?.id) return undefined;

      setSeedAnime(latest);
      getAnimeInfo(latest.id)
        .then((res) => {
          const recs = res?.data?.recommended_data || [];
          if (active && recs.length > 0) {
            setItems(recs.slice(0, 6));
          }
        })
        .catch(() => {});
    } catch {
      // ignore storage errors
    }
    return () => {
      active = false;
    };
  }, []);

  if (!seedAnime || items.length === 0) return null;

  const displayTitle =
    language === "EN"
      ? seedAnime.title
      : seedAnime.japanese_title || seedAnime.title;

  return (
    <CategoryCard
      label={`Because you watched ${displayTitle}`}
      data={items}
      className="mt-10"
      showViewMore={false}
    />
  );
}
