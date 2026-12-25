import { useState, useEffect } from "react";
import { useAuth } from "@/src/context/AuthContext";

function readBoolSetting(key, fallback = true) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return typeof parsed === "boolean" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function useWatchControl() {
  const { user } = useAuth();
  const [autoPlay, setAutoPlay] = useState(() =>
    readBoolSetting("autoPlay", true)
  );
  const [autoSkipIntro, setAutoSkipIntro] = useState(() =>
    readBoolSetting("autoSkipIntro", true)
  );
  const [autoNext, setAutoNext] = useState(() =>
    readBoolSetting("autoNext", true)
  );

  // Sync from logged-in user's Profile Settings when loaded/updated
  useEffect(() => {
    const s = user?.settings;
    if (!s) return;
    if (typeof s.autoPlay === "boolean") setAutoPlay(s.autoPlay);
    if (typeof s.autoNext === "boolean") setAutoNext(s.autoNext);
    if (typeof s.autoSkipIntroOutro === "boolean") {
      setAutoSkipIntro(s.autoSkipIntroOutro);
    }
  }, [
    user?.settings?.autoPlay,
    user?.settings?.autoNext,
    user?.settings?.autoSkipIntroOutro,
  ]);

  useEffect(() => {
    localStorage.setItem("autoPlay", JSON.stringify(autoPlay));
  }, [autoPlay]);

  useEffect(() => {
    localStorage.setItem("autoSkipIntro", JSON.stringify(autoSkipIntro));
  }, [autoSkipIntro]);

  useEffect(() => {
    localStorage.setItem("autoNext", JSON.stringify(autoNext));
  }, [autoNext]);

  return {
    autoPlay,
    setAutoPlay,
    autoSkipIntro,
    setAutoSkipIntro,
    autoNext,
    setAutoNext,
  };
}
