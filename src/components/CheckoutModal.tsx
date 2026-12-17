import { Check, CreditCard, ShieldCheck, Wallet, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { Work } from '../data/demoWorks'
import { formatWorkPrice, uiCopy, type Currency } from '../data/i18n'
import { getCadenceLabel } from '../data/studioTypes'

type CheckoutModalProps = {
  work: Work | null
  onClose: () => void
  onConfirmUnlock: (workId: string) => void
}

const CHANNELS = [
  { id: 'card', label: 'Carte bancaire', badge: 'Visa · Mastercard', icon: 'card' },
  { id: 'paypal', label: 'PayPal', badge: 'Express', icon: 'wallet' },
  { id: 'apple', label: 'Apple Pay', badge: 'Rapide', icon: 'wallet' },
  { id: 'google', label: 'Google Pay', badge: 'Rapide', icon: 'wallet' },
] as const

const CURRENCIES: Currency[] = ['EUR', 'USD', 'XOF']

export function CheckoutModal({ work, onClose, onConfirmUnlock }: CheckoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [currency, setCurrency] = useState<Currency>('EUR')
  const [channel, setChannel] = useState<string>('card')
  const t = uiCopy

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (work) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [work])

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
    const dialog = dialogRef.current
    if (dialog) dialog.returnValue = ''
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="tc-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {work && (
        <div className="tc-dialog-inner">
          <div className="tc-dialog-header">
            <div>
              <span className="demo-stamp" style={{ marginBottom: 8 }}>
                PROTOTYPE N1
              </span>
              <h1 id={titleId}>
                {work.pricingModel === 'subscription' ? t.checkoutSubscribeTitle : t.checkoutTitle}
              </h1>
            </div>
            <form method="dialog">
              <button type="submit" className="tc-dialog-close" aria-label={t.checkoutCancel}>
                <X size={18} />
              </button>
            </form>
          </div>

          <div className="tc-dialog-notice" role="note">
            <ShieldCheck size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
            {t.checkoutDemoAlert}
          </div>

          <div className="tc-dialog-summary">
            <div>
              <strong style={{ display: 'block', fontSize: 16 }}>{work.title}</strong>
              <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
                {work.pricingModel === 'subscription'
                  ? `Abonnement · ${getCadenceLabel(work.subscriptionCadence)} · résiliable librement`
                  : `${work.creator} · Achat définitif (${work.chapters} ${work.chapters === 1 ? t.chapterSingular : t.chaptersWord})`}
              </span>
            </div>
            <span className="tc-dialog-price">
              {formatWorkPrice(work.price, currency)}
              {work.pricingModel === 'subscription' ? '/mois' : ''}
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
                  {code}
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
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    {item.icon === 'card' ? (
                      <CreditCard size={15} aria-hidden="true" />
                    ) : (
                      <Wallet size={15} aria-hidden="true" />
                    )}
                    {item.label}
                  </span>
                  {channel === item.id ? (
                    <Check size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="tc-dialog-actions">
            <form method="dialog">
              <button type="submit" className="btn-ghost">
                {t.checkoutCancel}
              </button>
            </form>
            <button
              type="button"
              className="btn-primary"
              autoFocus
              onClick={() => {
                onConfirmUnlock(work.id)
                dialogRef.current?.close('unlocked')
              }}
            >
              {work.pricingModel === 'subscription' ? t.checkoutSubscribeConfirm : t.checkoutConfirm}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
