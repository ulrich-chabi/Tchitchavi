type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

export function BrandLogo({ size = 'md', showTagline = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34

  return (
    <span className={`tc-brand tc-brand--${size}`}>
      <svg
        className="tc-brand-emblem"
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`tc-emblem-frame-${size}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A36" />
            <stop offset="100%" stopColor="#D93218" />
          </linearGradient>
          <linearGradient id={`tc-emblem-spark-${size}`} x1="16" y1="14" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF5D6" />
            <stop offset="55%" stopColor="#F5B82E" />
            <stop offset="100%" stopColor="#FF9436" />
          </linearGradient>
        </defs>
        <path
          d="M12 6H56C57.6569 6 59 7.34315 59 9V48.5L49.5 58H8C6.34315 58 5 56.6569 5 55V13L12 6Z"
          fill="#0B0D14"
          stroke={`url(#tc-emblem-frame-${size})`}
          strokeWidth="3.5"
        />
        <path
          d="M14 14H50L46.5 23.5H36.5L31.5 49.5L21 51.5L26 23.5H12.5L14 14Z"
          fill={`url(#tc-emblem-frame-${size})`}
        />
        <path
          d="M35.5 28L51 22.5L44 35.5L51.5 34.5L35 51L39 38.5L32.5 39.5L35.5 28Z"
          fill={`url(#tc-emblem-spark-${size})`}
        />
      </svg>
      <span className="tc-brand-text">
        <span className="tc-brand-name">
          Tchitchavi<span className="tc-brand-dot">.</span>
        </span>
        {showTagline && <span className="tc-brand-sub">MANGA · BD · WEBTOON</span>}
      </span>
    </span>
  )
}
