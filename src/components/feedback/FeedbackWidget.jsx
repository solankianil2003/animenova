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
    icon: faBug,
    placeholder:
      "Which episode, server, or page has an issue? (Current page link is attached automatically)",
  },
  {
    id: "request",
    label: "Request Anime",
    icon: faFilm,
    placeholder:
      "Tell us the anime name (Sub/Dub or Season) you want us to add...",
  },
  {
    id: "suggestion",
    label: "Suggestion",
    icon: faLightbulb,
    placeholder:
      "Share an idea or feature that would make Animenova better for you...",
  },
  {
    id: "other",
    label: "Other",
    icon: faCommentDots,
    placeholder: "Write your message or feedback for the Animenova team...",
  },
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
      {/* Floating Feedback / Report Trigger */}
      <button
        type="button"
        onClick={() => {
          setSent(false);
          setError("");
          setOpen(true);
        }}
        aria-label="Report issue or send feedback"
        title="Report Issue / Send Suggestion"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#161726]/95 hover:bg-[#ffdd95] text-[#ffdd95] hover:text-[#0b0c14] border border-[#ffdd95]/35 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md text-xs sm:text-[13px] font-semibold transition-all duration-200"
      >
        <FontAwesomeIcon icon={faCommentDots} className="text-sm" />
        <span className="hidden sm:inline">Report / Feedback</span>
        <span className="sm:hidden">Report</span>
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#131420] border border-white/10 shadow-2xl overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#181928]">
              <div>
                <h2
                  id="feedback-modal-title"
                  className="text-base font-bold text-[#ffdd95]"
                >
                  Report Issue or Suggestion
                </h2>
                <p className="text-xs text-white/60 mt-0.5">
                  Goes directly to the Animenova team — even when offline
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close feedback modal"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>

            {sent ? (
              <div className="p-6 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 text-2xl">
                  <FontAwesomeIcon icon={faCheckCircle} />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Thank you! Report Sent
                </h3>
                <p className="text-xs sm:text-sm text-white/70 max-w-xs">
                  We received your message on Telegram and will check it as soon
                  as possible.
                </p>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                  >
                    Send Another
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#ffdd95] hover:bg-[#ffe7b3] text-[#0b0c14] text-xs font-bold transition"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
                {/* Category Pills */}
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? "bg-[#ffdd95]/15 border-[#ffdd95] text-[#ffdd95]"
                            : "bg-white/5 border-white/10 text-white/75 hover:bg-white/10"
                        }`}
                      >
                        <FontAwesomeIcon icon={cat.icon} className="text-xs" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Message */}
                <div>
                  <textarea
                    rows={4}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={activeCategory.placeholder}
                    className="w-full rounded-xl bg-[#0b0c14] border border-white/15 focus:border-[#ffdd95] outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 resize-none"
                    required
                  />
                  <div className="flex justify-end text-[11px] text-white/40 mt-1">
                    {message.length}/1200
                  </div>
                </div>

                {/* Optional Contact */}
                <input
                  type="text"
                  maxLength={120}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Your Telegram / Email / Discord (optional, for reply)"
                  className="w-full rounded-xl bg-[#0b0c14] border border-white/15 focus:border-[#ffdd95] outline-none px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-white/35"
                />

                {error && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#ffdd95] hover:bg-[#ffe7b3] disabled:opacity-60 text-[#0b0c14] font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <FontAwesomeIcon icon={faPaperPlane} />
                  <span>{submitting ? "Sending..." : "Send to Team"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
