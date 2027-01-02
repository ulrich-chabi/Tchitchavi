/**
 * Consent-gated creator advertising pixels (Meta Pixel & TikTok Pixel).
 * - Strict Loi n° 2017-20 / RGPD compliance (P07): ZERO external script loads and ZERO
 *   advertising event fires unless the visitor explicitly clicked "Accepter" on a creator page.
 * - Strict regex validation prevents XSS / arbitrary script injection from user-supplied IDs.
 */

export type CreatorPixelConsentState = 'granted' | 'denied' | null

export type CreatorPixelEvent = 'ViewContent' | 'InitiateCheckout' | 'Purchase'

export type CreatorPixelPayload = {
  contentId: string
  contentName: string
  value?: number
  currency?: string
}

const CONSENT_KEY = 'afrocomics:creator-pixels-consent:v1'
export const META_PIXEL_REGEX = /^[0-9]{10,20}$/
export const TIKTOK_PIXEL_REGEX = /^[A-Za-z0-9]{10,30}$/

const loadedMetaIds = new Set<string>()
const loadedTikTokIds = new Set<string>()
let metaScriptInjected = false
let tiktokScriptInjected = false

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void
      queue?: unknown[][]
      loaded?: boolean
      version?: string
    }
    _fbq?: unknown
    ttq?: {
      load?: (id: string) => void
      page?: () => void
      track?: (event: string, payload?: Record<string, unknown>) => void
      _i?: Record<string, unknown>
    }
  }
}

export function normalizeMetaPixelId(value: string): string {
  return value.replace(/\s+/g, '').trim()
}

export function normalizeTikTokPixelId(value: string): string {
  return value.replace(/\s+/g, '').trim()
}

export function isValidMetaPixelId(value: string): boolean {
  const clean = normalizeMetaPixelId(value)
  return clean === '' || META_PIXEL_REGEX.test(clean)
}

export function isValidTikTokPixelId(value: string): boolean {
  const clean = normalizeTikTokPixelId(value)
  return clean === '' || TIKTOK_PIXEL_REGEX.test(clean)
}

export function getCreatorPixelConsent(): CreatorPixelConsentState {
  if (typeof window === 'undefined') return null
  try {
    const val = window.localStorage.getItem(CONSENT_KEY)
    if (val === 'granted' || val === 'denied') return val
  } catch {
    // Ignore storage errors
  }
  return null
}

export function setCreatorPixelConsent(choice: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CONSENT_KEY, choice)
  } catch {
    // Ignore storage errors
  }
}

function ensureMetaPixel(pixelId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (!META_PIXEL_REGEX.test(pixelId)) return

  if (!window.fbq) {
    const fbqStub: NonNullable<Window['fbq']> = function (...args: unknown[]) {
      if (fbqStub.callMethod) {
        fbqStub.callMethod(...args)
      } else {
        fbqStub.queue?.push(args)
      }
    }
    fbqStub.queue = []
    fbqStub.loaded = true
    fbqStub.version = '2.0'
    window.fbq = fbqStub
    window._fbq = fbqStub
  }

  if (!metaScriptInjected) {
    metaScriptInjected = true
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(script)
  }

  if (!loadedMetaIds.has(pixelId)) {
    loadedMetaIds.add(pixelId)
    window.fbq('init', pixelId)
    window.fbq('track', 'PageView')
  }
}

function ensureTikTokPixel(pixelId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (!TIKTOK_PIXEL_REGEX.test(pixelId)) return

  if (!tiktokScriptInjected) {
    tiktokScriptInjected = true
    const script = document.createElement('script')
    script.async = true
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(pixelId)}&lib=ttq`
    script.onload = () => {
      if (!loadedTikTokIds.has(pixelId) && window.ttq?.load) {
        loadedTikTokIds.add(pixelId)
        window.ttq.load(pixelId)
        window.ttq.page?.()
      }
    }
    document.head.appendChild(script)
  } else if (!loadedTikTokIds.has(pixelId) && window.ttq?.load) {
    loadedTikTokIds.add(pixelId)
    window.ttq.load(pixelId)
    window.ttq.page?.()
  }
}

export function initCreatorPixels(metaPixelId?: string, tiktokPixelId?: string): void {
  if (getCreatorPixelConsent() !== 'granted') return
  const meta = normalizeMetaPixelId(metaPixelId ?? '')
  const tiktok = normalizeTikTokPixelId(tiktokPixelId ?? '')
  if (meta && META_PIXEL_REGEX.test(meta)) ensureMetaPixel(meta)
  if (tiktok && TIKTOK_PIXEL_REGEX.test(tiktok)) ensureTikTokPixel(tiktok)
}

export function trackCreatorPixelEvent(
  eventName: CreatorPixelEvent,
  payload: CreatorPixelPayload,
  metaPixelId?: string,
  tiktokPixelId?: string,
): void {
  if (getCreatorPixelConsent() !== 'granted') return
  const meta = normalizeMetaPixelId(metaPixelId ?? '')
  const tiktok = normalizeTikTokPixelId(tiktokPixelId ?? '')
  if (!meta && !tiktok) return

  initCreatorPixels(meta, tiktok)

  if (meta && META_PIXEL_REGEX.test(meta) && typeof window.fbq === 'function') {
    window.fbq('track', eventName, {
      content_ids: [payload.contentId],
      content_name: payload.contentName,
      content_type: 'product',
      ...(typeof payload.value === 'number' ? { value: payload.value } : {}),
      ...(payload.currency ? { currency: payload.currency } : {}),
    })
  }

  if (tiktok && TIKTOK_PIXEL_REGEX.test(tiktok) && typeof window.ttq?.track === 'function') {
    window.ttq.track(eventName, {
      content_id: payload.contentId,
      content_name: payload.contentName,
      content_type: 'product',
      ...(typeof payload.value === 'number' ? { value: payload.value } : {}),
      ...(payload.currency ? { currency: payload.currency } : {}),
    })
  }
}
