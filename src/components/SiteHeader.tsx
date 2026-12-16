import { BookMarked, Globe2, Home, Menu, Moon, Search, Sparkles, Sun, Users, X } from 'lucide-react'
import { uiCopy, type Language } from '../data/i18n'
import { followInternalLink } from '../lib/routing'
import { BrandLogo } from './BrandLogo'

type SiteHeaderProps = {
  page: string
  language: Language
  theme: 'dark' | 'light'
  menuOpen: boolean
  libraryCount: number
  onToggleMenu: () => void
  onToggleLanguage: () => void
  onToggleTheme: () => void
  onGoHome: () => void
  onGoDiscover: () => void
  onGoCreators: () => void
  onGoLibrary: () => void
  onGoPublish: () => void
}

export function SiteHeader({
  page,
  language,
  theme,
  menuOpen,
  libraryCount,
  onToggleMenu,
  onToggleLanguage,
  onToggleTheme,
  onGoHome,
  onGoDiscover,
  onGoCreators,
  onGoLibrary,
  onGoPublish,
}: SiteHeaderProps) {
  const t = uiCopy[language]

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
            aria-label={language === 'fr' ? 'Tchitchavi — accueil' : 'Tchitchavi — home'}
            onClick={(event) => followInternalLink(event, onGoHome)}
          >
            <BrandLogo size="md" />
          </a>

          <nav
            id="primary-navigation"
            className={`main-nav ${menuOpen ? 'is-open' : ''}`}
            aria-label={language === 'fr' ? 'Navigation principale' : 'Main navigation'}
          >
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
              className={page === 'creator' ? 'active' : ''}
              href="/#creators"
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
              className={page === 'publish' ? 'active' : ''}
              aria-current={page === 'publish' ? 'page' : undefined}
              href="/publier"
              onClick={(event) => followInternalLink(event, onGoPublish)}
            >
              <Sparkles size={15} aria-hidden="true" />
              {t.navPublish}
            </a>

            <div className="mobile-drawer-controls">
              <button type="button" onClick={onToggleLanguage}>
                {language === 'fr' ? 'English (EN)' : 'Français (FR)'}
              </button>
              <button type="button" onClick={onToggleTheme}>
                {theme === 'dark'
                  ? language === 'fr'
                    ? 'Mode clair'
                    : 'Light mode'
                  : language === 'fr'
                    ? 'Mode sombre'
                    : 'Dark mode'}
              </button>
            </div>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn header-lang-desktop"
              aria-label={t.languageSwitch}
              onClick={onToggleLanguage}
            >
              <Globe2 size={15} aria-hidden="true" />
              <span>{language.toUpperCase()}</span>
            </button>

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
