export function Logo({
  size = "md",
  showTagline = false,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 32;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="relaydeskGrad"
            x1="0"
            y1="0"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="9" fill="url(#relaydeskGrad)" />
        {/* Interlocking relay nodes representing Claude -> MCP -> Client Delivery */}
        <path
          d="M10 13.5C10 11.567 11.567 10 13.5 10H22.5C24.433 10 26 11.567 26 13.5C26 15.433 24.433 17 22.5 17H15.5L11.5 21V16.7C10.59 15.96 10 14.8 10 13.5Z"
          fill="white"
          fillOpacity="0.95"
        />
        <path
          d="M13.5 20H22.5C24.433 20 26 21.567 26 23.5C26 25.433 24.433 27 22.5 27H13.5C11.567 27 10 25.433 10 23.5C10 21.567 11.567 20 13.5 20Z"
          fill="white"
          fillOpacity="0.45"
        />
        <circle cx="22.5" cy="23.5" r="2" fill="white" />
      </svg>
      <div className="leading-tight">
        <span
          className={`font-bold tracking-tight text-[#0F172A] ${textSize}`}
        >
          Relay<span className="text-indigo-600">Desk</span>
        </span>
        {showTagline && (
          <p className="text-[11px] text-slate-500 font-medium">
            Client Delivery & MCP Ops
          </p>
        )}
      </div>
    </div>
  );
}
