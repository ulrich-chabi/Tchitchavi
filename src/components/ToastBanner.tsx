import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'

export type ToastMessage = {
  id: number
  text: string
  kind?: 'info' | 'success' | 'warn'
}

type ToastBannerProps = {
  toast: ToastMessage | null
  suppressed?: boolean
  onDismiss: () => void
}

type DocumentWithAriaNotify = Document & {
  ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void
}

export function ToastBanner({ toast, suppressed = false, onDismiss }: ToastBannerProps) {
  const popoverRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const timerRef = useRef<number | null>(null)
  const pausedRef = useRef(false)
  const visible = Boolean(toast && !suppressed)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleDismiss = useCallback(() => {
    clearTimer()
    if (!visible || pausedRef.current) return
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      onDismiss()
    }, 3200)
  }, [clearTimer, visible, onDismiss])

  useEffect(() => {
    const el = popoverRef.current
    if (!el) return

    if (visible && toast) {
      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      if (typeof el.showPopover === 'function') {
        try {
          if (!el.matches(':popover-open')) el.showPopover()
        } catch {
          // Ignore if already open or unsupported
        }
      }
      const doc = document as DocumentWithAriaNotify
      if (typeof doc.ariaNotify === 'function') {
        try {
          doc.ariaNotify(toast.text, { priority: 'normal' })
        } catch {
          // Fallback live region remains active
        }
      }
      scheduleDismiss()
    } else {
      clearTimer()
      if (typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) el.hidePopover()
        } catch {
          // Ignore if already closed
        }
      }
    }

    return clearTimer
  }, [visible, toast, scheduleDismiss, clearTimer])

  const handleManualClose = () => {
    clearTimer()
    const el = popoverRef.current
    const wasFocusedInside = Boolean(el && document.activeElement && el.contains(document.activeElement))
    onDismiss()
    if (wasFocusedInside && triggerRef.current?.isConnected) {
      triggerRef.current.focus()
    }
  }

  const kind = toast?.kind ?? 'success'

  return (
    <div role="region" aria-label="Notifications" className="tc-toast-region">
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {visible && toast ? toast.text : ''}
      </div>

      <div
        ref={popoverRef}
        className={`tc-toast tc-toast--${kind} ${visible ? 'is-open' : ''}`}
        {...({ popover: 'manual' } as Record<string, string>)}
        onMouseEnter={() => {
          pausedRef.current = true
          clearTimer()
        }}
        onMouseLeave={() => {
          pausedRef.current = false
          scheduleDismiss()
        }}
        onFocus={() => {
          pausedRef.current = true
          clearTimer()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            pausedRef.current = false
            scheduleDismiss()
          }
        }}
      >
        {visible && toast && (
          <>
            <span className="tc-toast-icon" aria-hidden="true">
              {kind === 'warn' ? (
                <AlertTriangle size={16} />
              ) : kind === 'info' ? (
                <Info size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
            </span>
            <span className="tc-toast-text">{toast.text}</span>
            <button
              type="button"
              className="tc-toast-close"
              aria-label="Fermer la notification"
              onClick={handleManualClose}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
