export type LivePaymentProvider = 'fedapay' | 'wave' | 'kkiapay' | 'cinetpay'
export type PaymentProvider = 'simulated' | LivePaymentProvider

export const WEST_AFRICA_PAYMENT_CHANNELS = {
  benin: ['MTN Mobile Money (MoMo)', 'Moov Money (Flooz)', 'Celtiis Cash', 'Visa / Mastercard'],
  uemoa_west_africa: ['Wave', 'Orange Money', 'MTN Mobile Money', 'Moov Money', 'Mixx by Yas / Free Money', 'Visa / Mastercard'],
} as const

export const ZERO_DECIMAL_CURRENCIES = new Set(['XOF', 'NGN', 'KES'])

const encoder = new TextEncoder()

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const left = a.trim().toLowerCase()
  const right = b.trim().toLowerCase()
  if (left.length === 0 || left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i)
  }
  return diff === 0
}

async function computeHmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  return toHex(signature)
}

/**
 * Verifies FedaPay webhook header `X-FEDAPAY-SIGNATURE`.
 * Supports both structured (`t=<unix>,s=<hex>`) and direct hex HMAC-SHA256 formats.
 */
export async function verifyFedaPaySignature(rawBody: string, headerValue: string | null, secret: string, toleranceSeconds = 300): Promise<boolean> {
  if (!headerValue || !secret) return false
  const parts = headerValue.split(',').map((item) => item.trim()).filter(Boolean)
  const timestampPart = parts.find((item) => item.startsWith('t='))
  const sigParts = parts.filter((item) => item.startsWith('s=') || item.startsWith('v1='))

  if (timestampPart && sigParts.length > 0) {
    const timestamp = Number(timestampPart.slice(2))
    if (!Number.isFinite(timestamp)) return false
    const now = Math.floor(Date.now() / 1000)
    if (Math.abs(now - timestamp) > toleranceSeconds) return false
    const expectedDot = await computeHmacSha256Hex(secret, `${timestampPart.slice(2)}.${rawBody}`)
    const expectedDirect = await computeHmacSha256Hex(secret, rawBody)
    return sigParts.some((part) => {
      const value = part.slice(part.indexOf('=') + 1)
      return timingSafeEqualHex(value, expectedDot) || timingSafeEqualHex(value, expectedDirect)
    })
  }

  const expected = await computeHmacSha256Hex(secret, rawBody)
  return timingSafeEqualHex(headerValue, expected)
}

/**
 * Verifies Wave Business webhook header `Wave-Signature: t=<unix>,v1=<hex>`.
 * Official specification: HMAC-SHA256 over `${timestamp}${rawBody}`, supporting multiple `v1=` during key rotation.
 */
export async function verifyWaveSignature(rawBody: string, headerValue: string | null, secret: string, toleranceSeconds = 300): Promise<boolean> {
  if (!headerValue || !secret) return false
  const parts = headerValue.split(',').map((item) => item.trim()).filter(Boolean)
  const timestampPart = parts.find((item) => item.startsWith('t='))
  const signatures = parts.filter((item) => item.startsWith('v1=')).map((item) => item.slice(3))
  if (!timestampPart || signatures.length === 0) return false

  const timestampStr = timestampPart.slice(2)
  const timestamp = Number(timestampStr)
  if (!Number.isFinite(timestamp)) return false
  const now = Math.floor(Date.now() / 1000)
  if (Math.abs(now - timestamp) > toleranceSeconds) return false

  const expected = await computeHmacSha256Hex(secret, `${timestampStr}${rawBody}`)
  return signatures.some((sig) => timingSafeEqualHex(sig, expected))
}

/**
 * Verifies direct HMAC-SHA256 signature headers used by CinetPay / KKiaPay gateways.
 */
export async function verifyDirectHmacSignature(rawBody: string, headerValue: string | null, secret: string): Promise<boolean> {
  if (!headerValue || !secret) return false
  const expected = await computeHmacSha256Hex(secret, rawBody)
  return timingSafeEqualHex(headerValue, expected)
}

export type CheckoutSessionRequest = {
  userId: string
  userEmail: string
  workId: string
  workTitle: string
  amount: number
  currency: string
  returnUrl: string
  cancelUrl: string
}

export type HostedCheckoutSession = {
  provider: LivePaymentProvider
  providerReference: string
  checkoutUrl: string
}

export async function createFedaPayCheckout(params: CheckoutSessionRequest): Promise<HostedCheckoutSession> {
  const apiKey = Deno.env.get('FEDAPAY_SECRET_KEY') ?? Deno.env.get('PAYMENT_SECRET_KEY')
  if (!apiKey) throw new Error('provider_not_configured')
  const env = (Deno.env.get('FEDAPAY_ENV') ?? 'sandbox').toLowerCase()
  const baseUrl = env === 'live' ? 'https://api.fedapay.com/v1' : 'https://sandbox-api.fedapay.com/v1'
  const roundedAmount = ZERO_DECIMAL_CURRENCIES.has(params.currency) ? Math.round(params.amount) : params.amount

  const createResponse = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: `Tchitchavi — ${params.workTitle}`.slice(0, 120),
      amount: roundedAmount,
      currency: { iso: params.currency },
      callback_url: params.returnUrl,
      customer: { email: params.userEmail },
      custom_metadata: {
        user_id: params.userId,
        work_id: params.workId,
        currency: params.currency,
      },
    }),
  })
  if (!createResponse.ok) throw new Error('provider_session_failed')
  const created = await createResponse.json() as { 'v1/transaction'?: { id?: number | string; reference?: string }; id?: number | string; reference?: string }
  const tx = created['v1/transaction'] ?? created
  const txId = tx.id
  if (!txId) throw new Error('provider_session_failed')

  const tokenResponse = await fetch(`${baseUrl}/transactions/${encodeURIComponent(String(txId))}/token`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
  })
  if (!tokenResponse.ok) throw new Error('provider_token_failed')
  const tokenData = await tokenResponse.json() as { url?: string }
  if (typeof tokenData.url !== 'string' || !tokenData.url.startsWith('https://')) {
    throw new Error('provider_token_failed')
  }
  return {
    provider: 'fedapay',
    providerReference: String(tx.reference ?? txId),
    checkoutUrl: tokenData.url,
  }
}

export async function createWaveCheckout(params: CheckoutSessionRequest): Promise<HostedCheckoutSession> {
  const apiKey = Deno.env.get('WAVE_API_KEY') ?? Deno.env.get('PAYMENT_SECRET_KEY')
  if (!apiKey) throw new Error('provider_not_configured')
  if (params.currency !== 'XOF') throw new Error('currency_not_supported_by_provider')

  const response = await fetch('https://api.wave.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: String(Math.round(params.amount)),
      currency: 'XOF',
      success_url: params.returnUrl,
      error_url: params.cancelUrl,
      client_reference: `${params.userId}:${params.workId}`,
    }),
  })
  if (!response.ok) throw new Error('provider_session_failed')
  const session = await response.json() as { id?: string; wave_launch_url?: string }
  if (!session.id || typeof session.wave_launch_url !== 'string' || !session.wave_launch_url.startsWith('https://')) {
    throw new Error('provider_session_failed')
  }
  return {
    provider: 'wave',
    providerReference: session.id,
    checkoutUrl: session.wave_launch_url,
  }
}
