import logoTitle from "@/src/config/logoTitle.js";
import website_name from "@/src/config/website.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTelegramPlane } from "@fortawesome/free-brands-svg-icons";
import { faCalendarDays, faCommentDots, faFilter, faUsers } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import { openFeedbackModal } from "../feedback/FeedbackWidget";

const AZ_ITEMS = [
  "All",
  "#",
  "0-9",
  ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
];

function Footer() {
  return (
    <footer className="relative w-full mt-16 border-t border-white/10 bg-[#0b0c14] text-white overflow-hidden">
      {/* Anime Character Background Banner */}
      <img
        src="/footer-banner.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-right opacity-40 sm:opacity-50 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b0c14] via-[#0b0c14]/90 to-[#0b0c14]/45 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c14] via-transparent to-[#0b0c14]/85 pointer-events-none" />

      <div className="relative z-10 max-w-[1680px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-6">
        {/* A-Z List */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-lg sm:text-xl font-bold tracking-wide text-[#ffe0a6]">
              A-Z LIST
            </p>
            <span className="hidden sm:inline-block h-4 w-[1px] bg-white/25" />
            <p className="text-xs sm:text-sm text-gray-300 font-medium">
              Searching anime order by alphabet name A to Z
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {AZ_ITEMS.map((item) => (
              <Link
                key={item}
                to={`/az-list/${
                  item === "All" ? "" : item === "#" ? "other" : item
                }`}
                className="px-2.5 py-1 rounded-md text-xs sm:text-[13px] font-bold bg-[#1a1c29]/90 border border-white/10 text-gray-200 hover:bg-[#ffe0a6] hover:text-black hover:border-[#ffe0a6] transition"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>

        {/* Brand & Quick Links */}
        <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/home" className="shrink-0">
              <img
                src="https://res.cloudinary.com/dvsposgjc/image/upload/v1738498794/cwbpwul5g65igexhypj9.webp"
                alt={logoTitle}
                className="w-[160px] sm:w-[185px] h-auto object-contain"
              />
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://t.me"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0088cc]/20 hover:bg-[#0088cc] border border-[#0088cc]/40 text-xs font-semibold text-sky-200 hover:text-white transition"
              >
                <FontAwesomeIcon icon={faTelegramPlane} />
                <span>Join Telegram</span>
              </a>
              <Link
                to="/watch2gether"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-[#ffe0a6] border border-white/10 text-xs font-semibold text-gray-200 hover:text-black transition"
              >
                <FontAwesomeIcon icon={faUsers} />
                <span>Watch2Gether</span>
              </Link>
              <Link
                to="/schedule"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-[#ffe0a6] border border-white/10 text-xs font-semibold text-gray-200 hover:text-black transition"
              >
                <FontAwesomeIcon icon={faCalendarDays} />
                <span>Schedule</span>
              </Link>
              <Link
                to="/filter"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-[#ffe0a6] border border-white/10 text-xs font-semibold text-gray-200 hover:text-black transition"
              >
                <FontAwesomeIcon icon={faFilter} />
                <span>Filter</span>
              </Link>
              <button
                type="button"
                onClick={openFeedbackModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ffdd95]/15 hover:bg-[#ffe0a6] border border-[#ffdd95]/35 text-xs font-semibold text-[#ffe0a6] hover:text-black transition"
              >
                <FontAwesomeIcon icon={faCommentDots} />
                <span>Report / Feedback</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[13px] font-medium text-gray-300">
            <Link to="/home" className="hover:text-[#ffe0a6] transition">
              Home
            </Link>
            <Link to="/top-airing" className="hover:text-[#ffe0a6] transition">
              Top Airing
            </Link>
            <Link to="/most-popular" className="hover:text-[#ffe0a6] transition">
              Most Popular
            </Link>
            <Link to="/movie" className="hover:text-[#ffe0a6] transition">
              Movies
            </Link>
            <Link to="/tv-series" className="hover:text-[#ffe0a6] transition">
              TV Series
            </Link>
          </div>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="flex flex-col gap-1.5 text-xs sm:text-[13px] text-gray-400 max-w-3xl leading-relaxed">
          <p>
            {website_name} does not host any files, it merely pulls streams from
            3rd party services. Legal issues should be taken up with the file
            hosts and providers. {website_name} is not responsible for any media
            files shown by the video providers.
          </p>
          <p className="text-gray-500 font-medium">
            © {new Date().getFullYear()} {website_name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
