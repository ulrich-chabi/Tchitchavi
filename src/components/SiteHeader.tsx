import { BookMarked, Home, Menu, Moon, Search, Sparkles, Sun, Users, X } from 'lucide-react'
import { useEffect } from 'react'
import { uiCopy } from '../data/i18n'
import { CREATORS_PATH, followInternalLink, STUDIO_HOME_PATH } from '../lib/routing'
import { BrandLogo } from './BrandLogo'

type SiteHeaderProps = {
  page: string
  theme: 'dark' | 'light'
  menuOpen: boolean
  libraryCount: number
  onToggleMenu: () => void
  onCloseMenu: () => void
  onToggleTheme: () => void
  onGoHome: () => void
  onGoDiscover: () => void
  onGoCreators: () => void
  onGoLibrary: () => void
  onGoPublish: () => void
}

export function SiteHeader({
  page,
  theme,
  menuOpen,
  libraryCount,
  onToggleMenu,
  onCloseMenu,
  onToggleTheme,
  onGoHome,
  onGoDiscover,
  onGoCreators,
  onGoLibrary,
  onGoPublish,
}: SiteHeaderProps) {
  const t = uiCopy

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen, onCloseMenu])

  return (
    <>
      <div className="tc-demo-ribbon" role="status">
        <span className="tc-demo-dot" aria-hidden="true" />
        <span>{t.demoRibbon}</span>
      </div>

      <header className="site-header">
        <div className="site-header-inner">
          <a
            className="brand"
            href="/"
            aria-label="Afrocomics — accueil"
            onClick={(event) => followInternalLink(event, onGoHome)}
          >
            <BrandLogo size="md" />
          </a>

          {menuOpen && (
            <div
              className="mobile-drawer-backdrop"
              aria-hidden="true"
              onClick={onCloseMenu}
            />
          )}

          <nav
            id="primary-navigation"
            className={`main-nav ${menuOpen ? 'is-open' : ''}`}
            aria-label="Navigation principale"
          >
            <div className="mobile-drawer-header">
              <BrandLogo size="sm" />
              <button
                type="button"
                className="tc-dialog-close"
                aria-label={t.closeMenu}
                onClick={onCloseMenu}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="main-nav-links">
              <a
                className={page === 'home' ? 'active' : ''}
                aria-current={page === 'home' ? 'page' : undefined}
                href="/"
                onClick={(event) => followInternalLink(event, onGoHome)}
              >
                <Home size={15} aria-hidden="true" />
                {t.navHome}
              </a>
              <a
                className={page === 'discover' ? 'active' : ''}
                aria-current={page === 'discover' ? 'page' : undefined}
                href="/decouvrir"
                onClick={(event) => followInternalLink(event, onGoDiscover)}
              >
                <Search size={15} aria-hidden="true" />
                {t.navSearch}
              </a>
              <a
                className={page === 'creators' || page === 'creator' ? 'active' : ''}
                aria-current={page === 'creators' ? 'page' : undefined}
                href={CREATORS_PATH}
                onClick={(event) => followInternalLink(event, onGoCreators)}
              >
                <Users size={15} aria-hidden="true" />
                {t.navCreators}
              </a>
              <a
                className={page === 'library' ? 'active' : ''}
                aria-current={page === 'library' ? 'page' : undefined}
                href="/bibliotheque"
                onClick={(event) => followInternalLink(event, onGoLibrary)}
              >
                <BookMarked size={15} aria-hidden="true" />
                {t.navLibrary}
                {libraryCount > 0 && <span className="nav-count-pill">{libraryCount}</span>}
              </a>
              <a
                className={page.startsWith('studio') ? 'active' : ''}
                aria-current={page === 'studio-home' ? 'page' : undefined}
                href={STUDIO_HOME_PATH}
                onClick={(event) => followInternalLink(event, onGoPublish)}
              >
                <Sparkles size={15} aria-hidden="true" />
                {t.navPublish}
              </a>
            </div>

            <div className="mobile-drawer-controls">
              <button type="button" onClick={onToggleTheme}>
                {theme === 'dark' ? (
                  <>
                    <Sun size={16} aria-hidden="true" /> Mode clair
                  </>
                ) : (
                  <>
                    <Moon size={16} aria-hidden="true" /> Mode sombre
                  </>
                )}
              </button>
            </div>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn header-theme-desktop"
              aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={onToggleMenu}
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              <span>{menuOpen ? t.closeMenu : t.openMenu}</span>
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
