import "./Bouncingloader.css";

const BouncingLoader = () => {
  return (
    <div
      className="anime-inline-loader"
      role="status"
      aria-label="Loading"
    >
      <svg viewBox="0 0 64 64" className="w-11 h-11">
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="none"
          stroke="rgba(255, 221, 149, 0.35)"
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
    </div>
  );
};

export default BouncingLoader;