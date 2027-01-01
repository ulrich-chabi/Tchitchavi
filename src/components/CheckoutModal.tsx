import { AlertTriangle, Check, CreditCard, Lock, LogIn, Wallet, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CustomChapterData, Work } from '../data/catalogTypes'
import { formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import { followInternalLink, trustPaths } from '../lib/routing'

type PaymentMethod = 'card' | 'paypal' | 'apple' | 'google'

export type CheckoutTarget = {
  work: Work
  chapter: CustomChapterData
}

type CheckoutModalProps = {
  target: CheckoutTarget | null
  defaultCurrency?: Currency
  isSignedIn: boolean
  isSupabaseConfigured: boolean
  onClose: () => void
  onRequireAuth: () => void
  onOpenRefunds: () => void
  onConfirmCheckout: (
    workId: string,
    chapterId: string,
    currency: Currency,
    paymentMethod: PaymentMethod,
    waiveWithdrawal: boolean,
  ) => Promise<{ ok: boolean; redirectUrl?: string; error: string | null }>
}

const CHANNELS: ReadonlyArray<{ id: PaymentMethod; label: string; badge: string; icon: 'card' | 'wallet' }> = [
  { id: 'card', label: 'Carte bancaire', badge: 'Visa · Mastercard', icon: 'card' },
  { id: 'paypal', label: 'PayPal', badge: 'Express', icon: 'wallet' },
  { id: 'apple', label: 'Apple Pay', badge: 'Rapide', icon: 'wallet' },
  { id: 'google', label: 'Google Pay', badge: 'Rapide', icon: 'wallet' },
]

const CURRENCIES: Currency[] = ['XOF', 'EUR', 'USD']

export function CheckoutModal({
  target,
  defaultCurrency,
  isSignedIn,
  isSupabaseConfigured,
  onClose,
  onRequireAuth,
  onOpenRefunds,
  onConfirmCheckout,
}: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [currency, setCurrency] = useState<Currency>(
    defaultCurrency ?? target?.chapter.priceCurrency ?? 'XOF',
  )
  const [channel, setChannel] = useState<PaymentMethod>('card')
  const [waiveWithdrawal, setWaiveWithdrawal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const t = uiCopy

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (target) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [target])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    let pressedOutside = false
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close()
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  const handleClose = () => {
    setError(null)
    setBusy(false)
    setWaiveWithdrawal(false)
    const dialog = dialogRef.current
    if (dialog) dialog.returnValue = ''
    onClose()
  }

  const handleSubmit = async () => {
    if (!target) return
    if (isSupabaseConfigured && !isSignedIn) {
      dialogRef.current?.close()
      onRequireAuth()
      return
    }
    if (!waiveWithdrawal) {
      setError('Veuillez cocher la confirmation d’accès numérique immédiat et d’acceptation des CGV pour continuer.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await onConfirmCheckout(target.work.id, target.chapter.id, currency, channel, waiveWithdrawal)
      if (!res.ok) {
        setError(res.error ?? 'Paiement indisponible pour le moment.')
      } else if (res.redirectUrl) {
        window.location.assign(res.redirectUrl)
      } else {
        dialogRef.current?.close('unlocked')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="tc-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {target && (
        <div className="tc-dialog-inner">
          <div className="tc-dialog-header">
            <div>
              <span className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                <Lock size={12} aria-hidden="true" />
                COMMANDE SÉCURISÉE · AFROCOMICS
              </span>
              <h1 id={titleId}>{t.checkoutTitle}</h1>
            </div>
            <form method="dialog">
              <button type="submit" className="tc-dialog-close" aria-label={t.checkoutCancel}>
                <X size={18} />
              </button>
            </form>
          </div>

          {error && (
            <div className="price-guard-error" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="tc-dialog-summary">
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: 16 }}>
                CH.{String(target.chapter.chapterNumber).padStart(2, '0')} · {target.chapter.title}
              </strong>
              <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
                {target.work.title} · {target.work.creator} · Accès permanent dans votre navigateur
              </span>
            </div>
            <span className="tc-dialog-price">
              {formatChapterPrice(target.chapter.priceAmount, target.chapter.priceCurrency, currency)}
            </span>
          </div>

          <div className="tc-field">
            <label htmlFor="checkout-currency">{t.checkoutCurrency}</label>
            <select
              id="checkout-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code === 'XOF' ? 'F CFA (XOF)' : code === 'EUR' ? 'Euro (€)' : 'Dollar ($)'}
                </option>
              ))}
            </select>
          </div>

          <div className="tc-field">
            <label>{t.checkoutChannel}</label>
            <div className="channel-grid">
              {CHANNELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`channel-option ${channel === item.id ? 'is-selected' : ''}`}
                  aria-pressed={channel === item.id}
                  onClick={() => setChannel(item.id)}
                >
                  <span className="channel-option-label">
                    {item.icon === 'card' ? (
                      <CreditCard size={15} aria-hidden="true" />
                    ) : (
                      <Wallet size={15} aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </span>
                  {channel === item.id ? (
                    <Check size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  ) : (
                    <span className="channel-option-badge">{item.badge}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {(!isSupabaseConfigured || isSignedIn) && (
            <label className="checkout-waiver-box">
              <input
                type="checkbox"
                checked={waiveWithdrawal}
                onChange={(e) => {
                  setWaiveWithdrawal(e.target.checked)
                  if (e.target.checked) setError(null)
                }}
              />
              <span>
                J’accepte les{' '}
                <a
                  href={trustPaths.refunds}
                  onClick={(e) => {
                    followInternalLink(e, () => {
                      dialogRef.current?.close()
                      onOpenRefunds()
                    })
                  }}
                >
                  Conditions de vente (CGV)
                </a>{' '}
                et demande l’accès immédiat à ce chapitre numérique, en reconnaissant renoncer à mon droit de
                rétractation dès sa mise à disposition.
              </span>
            </label>
          )}

          <p className="checkout-security-note">
            Aucune coordonnée bancaire n’est enregistrée par Afrocomics. Règlement unique pour ce chapitre, sans
            abonnement.
          </p>

          <div className="tc-dialog-actions">
            <form method="dialog">
              <button type="submit" className="btn-ghost" disabled={busy}>
                {t.checkoutCancel}
              </button>
            </form>
            <button
              type="button"
              className="btn-primary"
              autoFocus
              disabled={busy}
              onClick={() => void handleSubmit()}
            >
              {isSupabaseConfigured && !isSignedIn ? (
                <>
                  <LogIn size={16} aria-hidden="true" />
                  Se connecter pour continuer
                </>
              ) : busy ? (
                'Initialisation…'
              ) : (
                `Payer · ${formatChapterPrice(target.chapter.priceAmount, target.chapter.priceCurrency, currency)}`
              )}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
