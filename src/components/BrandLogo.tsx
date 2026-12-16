type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 38 : 32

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
          <linearGradient id={`tc-emblem-border-${size}`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A36" />
            <stop offset="100%" stopColor="#D93218" />
          </linearGradient>
          <linearGradient id={`tc-emblem-t-${size}`} x1="16" y1="15" x2="46" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF6847" />
            <stop offset="100%" stopColor="#E0381C" />
          </linearGradient>
        </defs>
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="14"
          fill="#0B0D14"
          stroke={`url(#tc-emblem-border-${size})`}
          strokeWidth="3.2"
        />
        <path
          d="M16 17H48L45.5 25.5H36.2V49H27.8V25.5H16V17Z"
          fill={`url(#tc-emblem-t-${size})`}
        />
      </svg>
      <span className="tc-brand-name">
        Tchitchavi<span className="tc-brand-dot">.</span>
      </span>
    </span>
  )
}
