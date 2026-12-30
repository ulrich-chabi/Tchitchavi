import { LEGAL_CONFIG } from '../config/legalConfig'
import { uiCopy } from '../data/i18n'
import { CREATORS_PATH, followInternalLink, STUDIO_HOME_PATH, trustPaths } from '../lib/routing'
import { BrandLogo } from './BrandLogo'
import type { TrustTopic } from './TrustCenter'

type SiteFooterProps = {
  onGoHome: () => void
  onGoDiscover: () => void
  onGoCreators: () => void
  onGoLibrary: () => void
  onGoPublish: () => void
  onOpenTrust: (topic: TrustTopic) => void
}

const CURRENT_YEAR = new Date().getFullYear()

const trustOrder: Array<{ topic: TrustTopic; key: keyof typeof uiCopy }> = [
  { topic: 'legal', key: 'footerLegal' },
  { topic: 'terms', key: 'footerTerms' },
  { topic: 'refunds', key: 'footerRefunds' },
  { topic: 'privacy', key: 'footerPrivacy' },
  { topic: 'cookies', key: 'footerCookies' },
  { topic: 'content', key: 'footerContent' },
  { topic: 'copyright', key: 'footerCopyright' },
  { topic: 'creator', key: 'footerCreatorGuide' },
]

export function SiteFooter({
  onGoHome,
  onGoDiscover,
  onGoCreators,
  onGoLibrary,
  onGoPublish,
  onOpenTrust,
}: SiteFooterProps) {
  const t = uiCopy

  return (
    <footer className="site-footer">
      <div className="tc-container">
        <div className="footer-grid">
          <div className="footer-main">
            <BrandLogo size="md" showParent />
            <p>{t.footerTagline}</p>
            <small>{t.footerOperatorNote}</small>
          </div>

          <div className="footer-col">
            <span className="footer-col-title">{t.footerExplore}</span>
            <a href="/" onClick={(e) => followInternalLink(e, onGoHome)}>
              {t.navHome}
            </a>
            <a href="/decouvrir" onClick={(e) => followInternalLink(e, onGoDiscover)}>
              {t.navSearch}
            </a>
            <a href={CREATORS_PATH} onClick={(e) => followInternalLink(e, onGoCreators)}>
              {t.navCreators}
            </a>
            <a href="/bibliotheque" onClick={(e) => followInternalLink(e, onGoLibrary)}>
              {t.navLibrary}
            </a>
            <a href={STUDIO_HOME_PATH} onClick={(e) => followInternalLink(e, onGoPublish)}>
              {t.navPublish}
            </a>
          </div>

          <div className="footer-col">
            <span className="footer-col-title">{t.footerInfo}</span>
            {trustOrder.map(({ topic, key }) => (
              <a
                key={topic}
                href={trustPaths[topic]}
                onClick={(e) => followInternalLink(e, () => onOpenTrust(topic))}
              >
                {t[key]}
              </a>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {CURRENT_YEAR} {LEGAL_CONFIG.brandName} · {LEGAL_CONFIG.operatorName}
          </span>
          <span>Récits illustrés chapitre par chapitre</span>
        </div>
      </div>
    </footer>
  )
}
