interface VLogoProps {
  size?: number;
  className?: string;
  /** Show just the icon square, no text */
  iconOnly?: boolean;
  /** Light variant for dark backgrounds */
  light?: boolean;
}

const VLogo = ({ size = 44, iconOnly = false, light = false, className = '' }: VLogoProps) => {
  const gradientId = `vlogo-bg-${Math.random().toString(36).substr(2, 9)}`;
  const gradientVId = `vlogo-v-${Math.random().toString(36).substr(2, 9)}`;
  const glowId = `vlogo-glow-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Icon */}
      <div
        style={{ width: size, height: size }}
        className="relative flex-shrink-0 rounded-[28%] overflow-hidden shadow-lg"
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Gradient definitions */}
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="50%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
            <linearGradient id={gradientVId} x1="8" y1="10" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="50%" stopColor="#E0E7FF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#C7D2FE" stopOpacity="0.9" />
            </linearGradient>
            <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id={`${gradientId}-shine`} x1="0" y1="0" x2="44" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="white" stopOpacity="0" />
              <stop offset="50%" stopColor="white" stopOpacity="0.3" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Background */}
          <rect width="44" height="44" rx="12" fill={`url(#${gradientId})`} />

          {/* Subtle inner glow */}
          <rect width="44" height="44" rx="12" fill="white" fillOpacity="0.08" />

          {/* Top highlight line */}
          <rect x="5" y="5" width="34" height="2" rx="1" fill="white" fillOpacity="0.35" />

          {/* V shape - bold and premium */}
          <path
            d="M9 11 L20.5 33 L22 36 L23.5 33 L35 11 L29.5 11 L22 26.5 L14.5 11 Z"
            fill={`url(#${gradientVId})`}
            filter={`url(#${glowId})`}
          />

          {/* Inner accent line on V */}
          <path
            d="M16 11 L22 24 L28 11"
            stroke="white"
            strokeWidth="1.2"
            strokeOpacity="0.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Shine effect overlay */}
          <rect x="0" y="0" width="44" height="44" rx="12" fill={`url(#${gradientId}-shine)`} opacity="0.5" style={{ mixBlendMode: 'overlay' }} />
        </svg>
      </div>

      {/* Text */}
      {!iconOnly && (
        <div className="flex flex-col">
          <p className={`font-bold text-base leading-tight tracking-tight ${light ? 'text-white' : 'text-foreground'}`}>
            مدیریت هوشمند
          </p>
          <p className={`text-xs leading-tight ${light ? 'text-white/60' : 'text-muted-foreground'}`}>
            سیستم جامع کسب و کار
          </p>
        </div>
      )}
    </div>
  );
};

export default VLogo;
