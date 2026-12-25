import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCheckCircle,
  faDownload,
  faMobileScreen,
  faTv,
} from "@fortawesome/free-solid-svg-icons";

const STEPS = [
  {
    step: "01",
    icon: faMobileScreen,
    title: "Tap 'Cast to TV' on Mobile",
    desc: 'Open any anime on your phone, tap the "Cast to TV" button below the video player, and you will get a fresh 6-digit TV code and QR code.',
  },
  {
    step: "02",
    icon: faTv,
    title: "Open /tv on Your Smart TV",
    desc: "Open your TV browser (Android TV, Samsung, LG, Fire TV, or any Smart TV) and go to /tv — or scan the QR code from your phone.",
  },
  {
    step: "03",
    icon: faDownload,
    title: "Save 'Animenova TV' App (One-Time)",
    desc: 'On the /tv page, tap "Install App" (or browser menu -> Add to Home Screen) once. Next time, open Animenova TV directly from your TV Apps without typing any URL!',
  },
  {
    step: "04",
    icon: faCheckCircle,
    title: "Enter Code & Control from Phone",
    desc: 'Type the 6-digit code on TV and tap "Connect TV". Your TV plays fullscreen anime while your phone becomes the remote (Next/Prev Ep, SUB/DUB, Pause, Stop Cast).',
  },
];

export default function TvGuide() {
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0e0e16] text-white pt-[96px] pb-16 px-4 max-[600px]:pt-[80px] max-[480px]:px-3">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 min-w-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            to="/home"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-300 hover:text-[#ffe0a6] transition"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/tv"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#ffe0a6] hover:bg-[#ffd27d] text-black text-xs font-bold transition"
          >
            <FontAwesomeIcon icon={faTv} />
            <span>Open TV Screen (/tv)</span>
          </Link>
        </div>

        <div className="bg-[#14141f] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col gap-3">
          <span className="w-fit px-3 py-1 rounded-full bg-[#ffe0a6]/15 border border-[#ffe0a6]/40 text-[#ffe0a6] text-xs font-bold">
            TV Cast Guide
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            How to Watch Animenova on Any Smart TV
          </h1>
          <p className="text-sm text-gray-300 leading-relaxed">
            Chromecast isn&apos;t built into every TV — that&apos;s why Animenova
            includes <strong className="text-[#ffe0a6]">Animenova TV</strong>,
            which works on <strong>any Smart TV browser</strong> with zero extra
            hardware.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-[#14141f] border border-white/10 rounded-xl p-5 flex flex-col gap-2.5 min-w-0"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-lg bg-[#ffe0a6]/15 border border-[#ffe0a6]/30 text-[#ffe0a6] flex items-center justify-center text-sm">
                  <FontAwesomeIcon icon={item.icon} />
                </span>
                <span className="text-xs font-extrabold tracking-widest text-gray-500">
                  STEP {item.step}
                </span>
              </div>
              <h2 className="text-base font-bold text-white">{item.title}</h2>
              <p className="text-xs sm:text-[13px] text-gray-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-[#181826] border border-[#ffe0a6]/25 rounded-xl p-4 sm:p-5 text-xs sm:text-sm text-gray-300 leading-relaxed">
          <p className="font-bold text-[#ffe0a6] mb-1">
            Tip for Fullscreen on TV:
          </p>
          <p>
            On the TV screen, use the{" "}
            <strong className="text-white">&quot;Fullscreen TV&quot;</strong>{" "}
            button in the top-right bar so your TV stays in fullscreen even when
            you switch episodes from your phone!
          </p>
        </div>
      </div>
    </div>
  );
}
