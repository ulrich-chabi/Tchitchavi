type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
  showParent?: boolean
}

export function BrandLogo({ size = 'md', showParent = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34

  return (
    <span className={`tc-brand tc-brand--${size}${showParent ? ' tc-brand--with-parent' : ''}`}>
      <svg
        className="tc-brand-emblem"
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="60" height="60" rx="4" fill="var(--logo-bg)" />
        <rect x="4" y="4" width="56" height="56" rx="1.5" stroke="var(--logo-frame)" strokeWidth="2.6" />
        <path
          d="M17.5 11.5H46.5L51.5 9.8L49.4 14.6L54.2 12.5L52.5 17.5V46.5L54.2 51.5L49.4 49.4L51.5 54.2L46.5 52.5H17.5L12.5 54.2L14.6 49.4L9.8 51.5L11.5 46.5V17.5L9.8 12.5L14.6 14.6L12.5 9.8Z"
          stroke="var(--logo-gold)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M27 17.5H34L31.8 37.5H26.8L27.3 33.5H22.3L20.6 37.5H15.5L27 17.5ZM29.3 22.3L24.9 29.7H28.5L29.3 22.3Z"
          fill="var(--logo-a)"
        />
        <path
          d="M37 26.5H47.4L48.4 28L47 32.9H42.7L43.2 30.9H38.8L36.8 40.9H41.4L42 38.7H46.4L45 44L43 45.5H33.4L32 43.7L35 28.3L37 26.5Z"
          fill="var(--logo-c)"
        />
      </svg>

      {showParent ? (
        <span className="tc-brand-stack">
          <span className="tc-brand-name">
            Afrocomics<span className="tc-brand-dot">.</span>
          </span>
          <span className="tc-brand-parent">BY WEB LABEL</span>
        </span>
      ) : (
        <span className="tc-brand-name">
          Afrocomics<span className="tc-brand-dot">.</span>
        </span>
      )}
    </span>
  )
}
