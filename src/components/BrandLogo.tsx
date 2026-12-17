type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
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
        <rect x="2" y="2" width="60" height="60" rx="4" fill="var(--logo-bg)" />
        <rect x="4" y="4" width="56" height="56" rx="1.5" stroke="var(--logo-frame)" strokeWidth="2.6" />
        <path
          d="M17.5 11.5H46.5L51.5 9.8L49.4 14.6L54.2 12.5L52.5 17.5V46.5L54.2 51.5L49.4 49.4L51.5 54.2L46.5 52.5H17.5L12.5 54.2L14.6 49.4L9.8 51.5L11.5 46.5V17.5L9.8 12.5L14.6 14.6L12.5 9.8Z"
          stroke="var(--logo-gold)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M18.4 17.5H23.1L21.1 31.8L24.7 23.8H28L30.2 31.8L36.2 17.5H41L31.8 38.5H27.2L25.4 30.2L21.1 38.5H16.2L18.4 17.5Z"
          fill="var(--logo-a)"
        />
        <path
          d="M39.8 27.5H44.6L38.4 41.6H47.4L45.8 46H31.7L39.8 27.5Z"
          fill="var(--logo-c)"
        />
      </svg>

      <span className="tc-brand-name">
        Web Label<span className="tc-brand-dot">.</span>
      </span>
    </span>
  )
}
