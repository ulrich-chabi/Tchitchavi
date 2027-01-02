import { Shield } from 'lucide-react'
import { followInternalLink, trustPaths } from '../lib/routing'

type CreatorPixelConsentBarProps = {
  creatorName: string
  hasMeta: boolean
  hasTikTok: boolean
  onAccept: () => void
  onDecline: () => void
  onOpenCookiesPolicy: () => void
}

export function CreatorPixelConsentBar({
  creatorName,
  hasMeta,
  hasTikTok,
  onAccept,
  onDecline,
  onOpenCookiesPolicy,
}: CreatorPixelConsentBarProps) {
  const providers = [hasMeta ? 'Meta' : null, hasTikTok ? 'TikTok' : null].filter(Boolean).join(' et ')

  return (
    <aside className="pixel-consent-bar" role="region" aria-label="Mesure publicitaire créateur">
      <div className="pixel-consent-copy">
        <span className="pixel-consent-title">
          <Shield size={15} aria-hidden="true" />
          Mesure de campagne ({providers}) activée par {creatorName}
        </span>
        <p>
          Ce créateur utilise un pixel {providers} pour mesurer ses publicités. Aucun script n’est chargé sans votre
          accord.{' '}
          <a href={trustPaths.cookies} onClick={(e) => followInternalLink(e, onOpenCookiesPolicy)}>
            Politique cookies
          </a>
        </p>
      </div>
      <div className="pixel-consent-actions">
        <button type="button" className="btn-secondary" onClick={onDecline}>
          Refuser
        </button>
        <button type="button" className="btn-primary" onClick={onAccept}>
          Accepter
        </button>
      </div>
    </aside>
  )
}
