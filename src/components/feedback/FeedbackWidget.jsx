import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBug,
  faCheckCircle,
  faCommentDots,
  faFilm,
  faLightbulb,
  faPaperPlane,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/src/context/AuthContext";

const CATEGORIES = [
  {
    id: "issue",
    label: "Report Issue",
    hint: "Broken video, audio, or bug",
    icon: faBug,
    accent: "text-rose-300 bg-rose-500/15 border-rose-400/30",
    activeRing:
      "border-rose-400/70 bg-rose-500/10 shadow-[0_0_18px_rgba(251,113,133,0.16)]",
    placeholder:
      "Tell us what went wrong (server name, episode number, etc.)...",
  },
  {
    id: "request",
    label: "Request Anime",
    hint: "Missing series, movie, or dub",
    icon: faFilm,
    accent: "text-[#ffbade] bg-[#ffbade]/15 border-[#ffbade]/30",
    activeRing:
      "border-[#ffbade]/75 bg-[#ffbade]/10 shadow-[0_0_18px_rgba(255,186,222,0.16)]",
    placeholder:
      "Write the anime title (Season, Sub/Dub) you want us to add...",
  },
  {
    id: "suggestion",
    label: "Suggest Idea",
    hint: "New feature or UI upgrade",
    icon: faLightbulb,
    accent: "text-[#ffdd95] bg-[#ffdd95]/15 border-[#ffdd95]/30",
    activeRing:
      "border-[#ffdd95]/75 bg-[#ffdd95]/10 shadow-[0_0_18px_rgba(255,221,149,0.16)]",
    placeholder:
      "Share an idea that would make Animenova even better...",
  },
  {
    id: "other",
    label: "Other / Chat",
    hint: "General feedback or hello",
    icon: faCommentDots,
    accent: "text-sky-300 bg-sky-500/15 border-sky-400/30",
    activeRing:
      "border-sky-400/75 bg-sky-500/10 shadow-[0_0_18px_rgba(56,189,248,0.16)]",
    placeholder: "Write your message for the Animenova team...",
  },
];

const QUICK_ISSUE_TAGS = [
  "Video not loading",
  "Sub/Dub out of sync",
  "Wrong episode",
  "Heavy buffering",
];

const COOLDOWN_KEY = "animenova_feedback_last_sent";

export function openFeedbackModal() {
  window.dispatchEvent(new CustomEvent("open-animenova-feedback"));
}

export default function FeedbackWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("issue");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const handler = () => {
      setSent(false);
      setError("");
      setOpen(true);
    };
    window.addEventListener("open-animenova-feedback", handler);
    return () => window.removeEventListener("open-animenova-feedback", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const activeCategory =
    CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  const handleQuickTag = (tag) => {
    setMessage((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `${tag}: `;
      if (trimmed.toLowerCase().includes(tag.toLowerCase())) return prev;
      return `${trimmed}\n${tag}: `;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError("Please write at least 5 characters.");
      return;
    }

    try {
      const last = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
      if (Date.now() - last < 15000) {
        setError("Please wait a few seconds before sending another message.");
        return;
      }
    } catch {
      // Ignore storage restrictions
    }

    setSubmitting(true);
    try {
      const device =
        window.innerWidth < 768
          ? `Mobile (${window.innerWidth}px)`
          : `Desktop (${window.innerWidth}px)`;

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: trimmed,
          contact: contact.trim(),
          pageUrl: window.location.href,
          device,
          username: user?.username || "",
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.ok) {
        setError(data?.error || "Failed to send. Please try again.");
        setSubmitting(false);
        return;
      }

      try {
        sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        // Ignore
      }

      setSent(true);
      setMessage("");
      setContact("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Sleek Anime-Themed Floating Trigger */}
      <button
        type="button"
        onClick={() => {
          setSent(false);
          setError("");
          setOpen(true);
        }}
        aria-label="Report issue or send feedback"
        title="Report Issue / Request Anime / Feedback"
        className="group fixed bottom-4 left-4 z-[99999] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#131422]/95 hover:bg-[#1a1c2e] text-white border border-[#ffdd95]/35 hover:border-[#ffbade]/70 shadow-[0_8px_28px_rgba(0,0,0,0.55)] backdrop-blur-md text-xs sm:text-[13px] font-semibold transition-all duration-200 hover:-translate-y-0.5"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ffbade] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ffdd95]" />
        </span>
        <FontAwesomeIcon
          icon={faCommentDots}
          className="text-sm text-[#ffdd95] group-hover:text-[#ffbade] transition-colors"
        />
        <span className="hidden sm:inline bg-gradient-to-r from-[#ffdd95] to-[#ffbade] bg-clip-text text-transparent font-bold">
          Report / Request
        </span>
        <span className="sm:hidden text-[#ffdd95] font-bold">Report</span>
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div
            className="w-full max-w-[460px] rounded-2xl bg-[#11121d] border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Anime-Styled Header */}
            <div className="relative px-5 py-4 border-b border-white/10 overflow-hidden bg-gradient-to-r from-[#171829] via-[#1c1a2e] to-[#171829]">
              <div
                className="absolute -right-8 -top-8 w-36 h-36 rounded-full blur-2xl opacity-30 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle, #ffbade 0%, #ffdd95 50%, transparent 75%)",
                }}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* Spirit Star Crest Badge */}
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-[#ffdd95]/20 to-[#ffbade]/20 border border-[#ffdd95]/35 flex items-center justify-center shadow-inner">
                    <svg viewBox="0 0 32 32" className="w-5 h-5">
                      <polygon
                        points="16,3 19.5,12.5 29,16 19.5,19.5 16,29 12.5,19.5 3,16 12.5,12.5"
                        fill="#ffdd95"
                      />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        id="feedback-modal-title"
                        className="text-base font-bold bg-gradient-to-r from-[#ffdd95] to-[#ffbade] bg-clip-text text-transparent"
                      >
                        Animenova Support Desk
                      </h2>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#ffbade]/15 text-[#ffbade] border border-[#ffbade]/25">
                        Direct
                      </span>
                    </div>
                    <p className="text-xs text-white/65 mt-0.5">
                      Report a bug, request an anime, or share an idea anytime
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close feedback modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/55 hover:text-white hover:bg-white/10 transition shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>
            </div>

            {sent ? (
              <div className="p-7 text-center flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-[#ffdd95]/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 text-2xl shadow-[0_0_24px_rgba(52,211,153,0.2)]">
                  <FontAwesomeIcon icon={faCheckCircle} />
                </div>
                <h3 className="text-lg font-bold text-white">
                  Arigatou! Message Received
                </h3>
                <p className="text-xs sm:text-sm text-white/70 max-w-xs leading-relaxed">
                  Your scroll was delivered straight to the Animenova team.
                  We&apos;ll look into it soon!
                </p>
                <div className="flex gap-2.5 mt-3">
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                  >
                    Send Another
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffdd95] to-[#ffbade] text-[#0b0c14] text-xs font-bold transition hover:opacity-95"
                  >
                    Back to Anime
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="p-4 sm:p-5 flex flex-col gap-3.5"
              >
                {/* Category Cards */}
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl text-left border transition-all duration-150 ${
                          active
                            ? cat.activeRing
                            : "bg-white/[0.03] border-white/10 hover:bg-white/[0.07]"
                        }`}
                      >
                        <span
                          className={`w-7 h-7 shrink-0 rounded-lg border flex items-center justify-center text-xs ${cat.accent}`}
                        >
                          <FontAwesomeIcon icon={cat.icon} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white leading-tight">
                            {cat.label}
                          </div>
                          <div className="text-[10px] text-white/50 truncate mt-0.5">
                            {cat.hint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Issue Chips */}
                {category === "issue" && (
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_ISSUE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleQuickTag(tag)}
                        className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-[#ffdd95]/15 border border-white/10 hover:border-[#ffdd95]/40 text-[11px] font-medium text-white/75 hover:text-[#ffdd95] transition"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                )}

                {/* Message Box */}
                <div>
                  <textarea
                    rows={4}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={activeCategory.placeholder}
                    className="w-full rounded-xl bg-[#0b0c14] border border-white/15 focus:border-[#ffdd95] outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 resize-none transition"
                    required
                  />
                  <div className="flex items-center justify-between text-[11px] text-white/40 mt-1">
                    <span>Page info is attached automatically</span>
                    <span>{message.length}/1200</span>
                  </div>
                </div>

                {/* Optional Contact */}
                <input
                  type="text"
                  maxLength={120}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Your Telegram / Email / Discord (optional, for reply)"
                  className="w-full rounded-xl bg-[#0b0c14] border border-white/15 focus:border-[#ffbade] outline-none px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/35 transition"
                />

                {error && (
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#ffdd95] to-[#ffbade] hover:opacity-95 disabled:opacity-60 text-[#0b0c14] font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(255,221,149,0.2)] transition"
                >
                  <FontAwesomeIcon icon={faPaperPlane} />
                  <span>
                    {submitting ? "Sending Scroll..." : "Send to Team"}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
