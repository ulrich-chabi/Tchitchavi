/**
 * Privacy-first analytics & AI traffic attribution adapter (CAP_ANALYTICS_TRACKING_AB).
 * - Zero network request, zero cookie, zero storage write before explicit opt-in consent.
 * - Strict lowercase_with_underscores event naming.
 * - Deferred execution off the INP interaction critical path.
 * - Uses fetchLater() when supported (with visibilitychange/keepalive fallback) only if both
 *   explicit consent and VITE_ANALYTICS_ENDPOINT are active.
 */

export type TrafficSourceGroup = 'ai_traffic' | 'search' | 'social' | 'referral' | 'direct'

export type TrafficAttribution = {
  traffic_source_group: TrafficSourceGroup
  ai_engine: string | null
  referrer_host: string | null
}

export type AnalyticsEventName =
  | 'page_view'
  | 'view_item'
  | 'begin_checkout'
  | 'share_chapter_link'
  | 'creator_start_series'
  | 'search_catalog'
  | 'faq_toggle'

type AnalyticsPayloadValue = string | number | boolean | null | undefined

const CONSENT_STORAGE_KEY = 'afrocomics:analytics-consent:v1'
const EVENT_NAME_PATTERN = /^[a-z][a-z0-9_]{1,48}$/

const AI_ENGINES: ReadonlyArray<{ host: string; engine: string }> = [
  { host: 'chatgpt.com', engine: 'chatgpt' },
  { host: 'chat.openai.com', engine: 'chatgpt' },
  { host: 'claude.ai', engine: 'claude' },
  { host: 'perplexity.ai', engine: 'perplexity' },
  { host: 'gemini.google.com', engine: 'gemini' },
  { host: 'copilot.microsoft.com', engine: 'copilot' },
  { host: 'you.com', engine: 'you' },
  { host: 'phind.com', engine: 'phind' },
]

const SEARCH_HOSTS = ['google.', 'bing.com', 'duckduckgo.com', 'qwant.com', 'ecosia.org', 'yahoo.com', 'search.brave.com']
const SOCIAL_HOSTS = ['facebook.com', 'fb.com', 'm.facebook.com', 'l.facebook.com', 'instagram.com', 'l.instagram.com', 'tiktok.com', 't.co', 'x.com', 'twitter.com', 'whatsapp.com', 'youtube.com', 'youtu.be', 'linkedin.com']

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>
    fetchLater?: (
      input: RequestInfo | URL,
      init?: RequestInit & { activateAfter?: number },
    ) => { readonly activated: boolean }
  }
}

export function classifyTrafficSource(referrer?: string, currentHost?: string): TrafficAttribution {
  const raw = (referrer ?? (typeof document !== 'undefined' ? document.referrer : '')).trim()
  if (!raw) {
    return { traffic_source_group: 'direct', ai_engine: null, referrer_host: null }
  }

  let host = ''
  try {
    host = new URL(raw).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return { traffic_source_group: 'direct', ai_engine: null, referrer_host: null }
  }

  const selfHost = (currentHost ?? (typeof window !== 'undefined' ? window.location.hostname : '')).toLowerCase().replace(/^www\./, '')
  if (selfHost && host === selfHost) {
    return { traffic_source_group: 'direct', ai_engine: null, referrer_host: host }
  }

  const aiMatch = AI_ENGINES.find((item) => host === item.host || host.endsWith(`.${item.host}`))
  if (aiMatch) {
    return { traffic_source_group: 'ai_traffic', ai_engine: aiMatch.engine, referrer_host: host }
  }

  if (SEARCH_HOSTS.some((h) => host.includes(h))) {
    return { traffic_source_group: 'search', ai_engine: null, referrer_host: host }
  }

  if (SOCIAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    return { traffic_source_group: 'social', ai_engine: null, referrer_host: host }
  }

  return { traffic_source_group: 'referral', ai_engine: null, referrer_host: host }
}

export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === 'granted'
  } catch {
    return false
  }
}

export function setAnalyticsConsent(granted: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (granted) {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'granted')
    } else {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY)
    }
  } catch {
    // Ignore restricted storage environments
  }
}

function scheduleDeferred(task: () => void): void {
  if (typeof window === 'undefined') return
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback
  if (typeof ric === 'function') {
    ric(task, { timeout: 1200 })
    return
  }
  window.setTimeout(task, 0)
}

function sendDeferredBeacon(endpoint: string, payload: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !endpoint) return
  const body = JSON.stringify(payload)
  if (typeof window.fetchLater === 'function') {
    try {
      window.fetchLater(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      })
      return
    } catch {
      // Fallback below if fetchLater quota is exceeded
    }
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon(endpoint, blob)
      return
    }
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    // Ignore telemetry delivery failures
  }
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params: Record<string, AnalyticsPayloadValue> = {},
): void {
  if (typeof window === 'undefined') return
  if (!EVENT_NAME_PATTERN.test(eventName)) return
  // Hard compliance gate (Loi 2017-20 / RGPD): zero telemetry before explicit consent.
  if (!hasAnalyticsConsent()) return

  const attribution = classifyTrafficSource()
  const endpoint = (import.meta.env.VITE_ANALYTICS_ENDPOINT ?? '').trim()

  scheduleDeferred(() => {
    const record: Record<string, unknown> = {
      event: eventName,
      timestamp: Date.now(),
      page_path: window.location.pathname,
      ...attribution,
      ...params,
    }

    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(record)
    }

    if (endpoint) {
      sendDeferredBeacon(endpoint, record)
    }
  })
}
