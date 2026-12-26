import "./Bouncingloader.css";

const BouncingLoader = ({ label = "" }) => {
  return (
    <div
      className="anime-inline-loader flex-col gap-2.5"
      role="status"
      aria-label={label || "Loading"}
    >
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="none"
          stroke="rgba(255, 221, 149, 0.38)"
          strokeWidth="2.5"
          strokeDasharray="12 6"
          className="anime-inline-ring-outer"
        />
        <circle
          cx="32"
          cy="32"
          r="17"
          fill="none"
          stroke="#ffbade"
          strokeWidth="2.5"
          strokeDasharray="22 12"
          strokeLinecap="round"
          className="anime-inline-ring-inner"
        />
        <polygon
          points="32,23 34.5,29.5 41,32 34.5,34.5 32,41 29.5,34.5 23,32 29.5,29.5"
          fill="#ffdd95"
          className="anime-inline-star"
        />
      </svg>
      {label && (
        <span className="text-xs font-semibold tracking-wider text-[#ffdd95] uppercase">
          {label}
        </span>
      )}
    </div>
  );
};

export default BouncingLoader;