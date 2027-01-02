import { AlertTriangle, Check, CreditCard, Lock, LogIn, Tag, Wallet, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CustomChapterData, Work } from '../data/catalogTypes'
import { formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import type { PromoPreviewResult } from '../lib/afrocomicsApi'
import { followInternalLink, trustPaths } from '../lib/routing'

type PaymentMethod = 'card' | 'paypal' | 'apple' | 'google'

export type CheckoutTarget =
  | {
      kind: 'chapter'
      work: Work
      chapter: CustomChapterData
    }
  | {
      kind: 'bundle'
      work: Work
      chapterCount: number
      bundlePriceAmount: number
      bundlePriceCurrency: Currency
    }

type CheckoutModalProps = {
  target: CheckoutTarget | null
  defaultCurrency?: Currency
  isSignedIn: boolean
  isSupabaseConfigured: boolean
  onClose: () => void
  onRequireAuth: () => void
  onOpenRefunds: () => void
  onValidatePromo: (params: {
    purchaseKind: 'chapter' | 'bundle'
    workId: string
    chapterId?: string
    currency: Currency
    promoCode: string
  }) => Promise<PromoPreviewResult>
  onConfirmCheckout: (
    purchaseKind: 'chapter' | 'bundle',
    workId: string,
    chapterId: string | undefined,
    currency: Currency,
    paymentMethod: PaymentMethod,
    waiveWithdrawal: boolean,
    promoCode?: string,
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
  onValidatePromo,
  onConfirmCheckout,
}: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const baseTargetCurrency: Currency =
    target?.kind === 'bundle'
      ? target.bundlePriceCurrency
      : target?.chapter.priceCurrency ?? 'XOF'
  const [currency, setCurrency] = useState<Currency>(defaultCurrency ?? baseTargetCurrency)
  const [channel, setChannel] = useState<PaymentMethod>('card')
  const [waiveWithdrawal, setWaiveWithdrawal] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [promoBusy, setPromoBusy] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [appliedPromo, setAppliedPromo] = useState<PromoPreviewResult | null>(null)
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
    setPromoInput('')
    setPromoError(null)
    setAppliedPromo(null)
    const dialog = dialogRef.current
    if (dialog) dialog.returnValue = ''
    onClose()
  }

  const baseAmount = target
    ? target.kind === 'bundle'
      ? target.bundlePriceAmount
      : target.chapter.priceAmount
    : 0
  const baseCurrency: Currency = target
    ? target.kind === 'bundle'
      ? target.bundlePriceCurrency
      : target.chapter.priceCurrency
    : 'XOF'

  const baseFormattedPrice = formatChapterPrice(baseAmount, baseCurrency, currency)
  const finalFormattedPrice =
    appliedPromo?.valid && typeof appliedPromo.finalAmount === 'number'
      ? formatChapterPrice(appliedPromo.finalAmount, appliedPromo.currency ?? currency, currency)
      : baseFormattedPrice

  const handleApplyPromo = async () => {
    if (!target) return
    const clean = promoInput.trim().toUpperCase()
    if (!clean) {
      setPromoError('Saisissez un code promo avant de cliquer sur Appliquer.')
      return
    }
    setPromoBusy(true)
    setPromoError(null)
    try {
      const res = await onValidatePromo({
        purchaseKind: target.kind,
        workId: target.work.id,
        chapterId: target.kind === 'chapter' ? target.chapter.id : undefined,
        currency,
        promoCode: clean,
      })
      if (!res.valid) {
        setAppliedPromo(null)
        setPromoError(res.error ?? 'Code promo invalide ou expiré.')
      } else {
        setAppliedPromo(res)
        setPromoInput(res.code ?? clean)
        setPromoError(null)
      }
    } finally {
      setPromoBusy(false)
    }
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
      const res = await onConfirmCheckout(
        target.kind,
        target.work.id,
        target.kind === 'chapter' ? target.chapter.id : undefined,
        currency,
        channel,
        waiveWithdrawal,
        appliedPromo?.valid ? appliedPromo.code : undefined,
      )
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
              <h1 id={titleId}>
                {target.kind === 'bundle' ? 'Acheter le Pack Intégral' : t.checkoutTitle}
              </h1>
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
                {target.kind === 'bundle'
                  ? `Pack Intégral · ${target.work.title}`
                  : `CH.${String(target.chapter.chapterNumber).padStart(2, '0')} · ${target.chapter.title}`}
              </strong>
              <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
                {target.kind === 'bundle'
                  ? `${target.chapterCount} chapitres publiés · ${target.work.creator} · Accès permanent dans votre navigateur`
                  : `${target.work.title} · ${target.work.creator} · Accès permanent dans votre navigateur`}
              </span>
            </div>
            <div className="tc-dialog-price-stack">
              {appliedPromo?.valid && (
                <span className="tc-dialog-price-old">{baseFormattedPrice}</span>
              )}
              <span className="tc-dialog-price">{finalFormattedPrice}</span>
            </div>
          </div>

          <div className="tc-field">
            <label htmlFor="checkout-currency">{t.checkoutCurrency}</label>
            <select
              id="checkout-currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value as Currency)
                setAppliedPromo(null)
                setPromoError(null)
              }}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code === 'XOF' ? 'F CFA (XOF)' : code === 'EUR' ? 'Euro (€)' : 'Dollar ($)'}
                </option>
              ))}
            </select>
          </div>

          {isSupabaseConfigured && (
            <div className="tc-field">
              <label htmlFor="checkout-promo-input">Code promo (optionnel)</label>
              {appliedPromo?.valid ? (
                <div className="promo-applied-pill">
                  <span>
                    <Tag size={14} aria-hidden="true" />
                    <strong>{appliedPromo.code}</strong> appliqué ({appliedPromo.discountLabel})
                  </span>
                  <button
                    type="button"
                    className="btn-ghost promo-remove-btn"
                    onClick={() => {
                      setAppliedPromo(null)
                      setPromoInput('')
                      setPromoError(null)
                    }}
                  >
                    Retirer
                  </button>
                </div>
              ) : (
                <div className="promo-apply-row">
                  <input
                    id="checkout-promo-input"
                    type="text"
                    value={promoInput}
                    placeholder="Ex. LANCEMENT20"
                    autoCapitalize="characters"
                    maxLength={24}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase())
                      if (promoError) setPromoError(null)
                    }}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={promoBusy || !promoInput.trim()}
                    onClick={() => void handleApplyPromo()}
                  >
                    {promoBusy ? 'Vérification…' : 'Appliquer'}
                  </button>
                </div>
              )}
              {promoError && (
                <span className="promo-inline-error" role="alert">
                  {promoError}
                </span>
              )}
            </div>
          )}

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
                et demande l’accès immédiat à{' '}
                {target.kind === 'bundle' ? 'ce pack intégral numérique' : 'ce chapitre numérique'}, en reconnaissant
                renoncer à mon droit de rétractation dès sa mise à disposition.
              </span>
            </label>
          )}

          <p className="checkout-security-note">
            Aucune coordonnée bancaire n’est enregistrée par Afrocomics. Règlement unique, sans abonnement.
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
                `Payer · ${finalFormattedPrice}`
              )}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
