import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  type LivePaymentProvider,
  verifyDirectHmacSignature,
  verifyFedaPaySignature,
  verifyWaveSignature,
} from '../_shared/payments.ts'

const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const currencies = new Set(['XOF', 'NGN', 'KES', 'EUR', 'USD'])

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers })
}

function logEvent(level: 'info' | 'warn' | 'error', requestId: string, details: Record<string, unknown>) {
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), level, request_id: requestId, ...details }))
}

function detectProvider(request: Request): LivePaymentProvider | null {
  const param = new URL(request.url).searchParams.get('provider')?.toLowerCase()
  if (param === 'fedapay' || param === 'wave' || param === 'kkiapay' || param === 'cinetpay') return param
  if (request.headers.get('X-FEDAPAY-SIGNATURE')) return 'fedapay'
  if (request.headers.get('Wave-Signature')) return 'wave'
  if (request.headers.get('x-token')) return 'cinetpay'
  if (request.headers.get('x-kkiapay-signature')) return 'kkiapay'
  return null
}

function webhookSecretFor(provider: LivePaymentProvider): string {
  const specific = provider === 'fedapay'
    ? Deno.env.get('FEDAPAY_WEBHOOK_SECRET')
    : provider === 'wave'
      ? Deno.env.get('WAVE_WEBHOOK_SECRET')
      : provider === 'kkiapay'
        ? Deno.env.get('KKIAPAY_WEBHOOK_SECRET')
        : Deno.env.get('CINETPAY_WEBHOOK_SECRET')
  return specific || Deno.env.get('PAYMENT_WEBHOOK_SECRET') || ''
}

type NormalizedWebhook = {
  eventId: string
  eventType: string
  approved: boolean
  providerReference: string
  userId: string
  workId: string
  currency: string
  amount: number
  channel: string
}

function parseWebhookPayload(provider: LivePaymentProvider, payload: Record<string, unknown>): NormalizedWebhook | null {
  if (provider === 'fedapay') {
    const entity = (payload.entity ?? {}) as Record<string, unknown>
    const metadata = (entity.custom_metadata ?? payload.custom_metadata ?? {}) as Record<string, unknown>
    const eventType = String(payload.name ?? payload.event ?? '')
    const ref = String(entity.reference ?? entity.id ?? '')
    const eventId = String(payload.id ?? `${eventType}:${ref}`)
    return {
      eventId,
      eventType,
      approved: eventType === 'transaction.approved' || entity.status === 'approved',
      providerReference: ref,
      userId: String(metadata.user_id ?? ''),
      workId: String(metadata.work_id ?? ''),
      currency: String(metadata.currency ?? (entity.currency as Record<string, unknown> | undefined)?.iso ?? 'XOF').toUpperCase(),
      amount: Math.round(Number(entity.amount ?? 0)),
      channel: String(entity.mode ?? 'fedapay'),
    }
  }

  if (provider === 'wave') {
    const data = (payload.data ?? {}) as Record<string, unknown>
    const eventType = String(payload.type ?? '')
    const clientRef = String(data.client_reference ?? '')
    const [userId = '', workId = ''] = clientRef.split(':')
    return {
      eventId: String(payload.id ?? `${eventType}:${String(data.id ?? '')}`),
      eventType,
      approved: eventType === 'checkout.session.completed' && data.payment_status === 'succeeded',
      providerReference: String(data.id ?? ''),
      userId,
      workId,
      currency: String(data.currency ?? 'XOF').toUpperCase(),
      amount: Math.round(Number(data.amount ?? 0)),
      channel: 'wave',
    }
  }

  // Generic normalized payload for KKiaPay / CinetPay
  const metadata = (payload.metadata ?? {}) as Record<string, unknown>
  const eventType = String(payload.event ?? payload.status ?? 'payment.update')
  const ref = String(payload.transaction_id ?? payload.cpm_trans_id ?? payload.id ?? '')
  return {
    eventId: String(payload.event_id ?? `${eventType}:${ref}`),
    eventType,
    approved: payload.status === 'SUCCESS' || payload.status === 'ACCEPTED' || eventType === 'transaction.succeeded',
    providerReference: ref,
    userId: String(metadata.user_id ?? ''),
    workId: String(metadata.work_id ?? ''),
    currency: String(payload.currency ?? metadata.currency ?? 'XOF').toUpperCase(),
    amount: Math.round(Number(payload.amount ?? 0)),
    channel: String(payload.payment_method ?? provider),
  }
}

Deno.serve(async (request) => {
  const requestId = crypto.randomUUID()
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)

  const contentLength = Number(request.headers.get('Content-Length') ?? 0)
  if (contentLength > 65536) return reply({ error: 'Requête trop volumineuse.' }, 413)

  const provider = detectProvider(request)
  if (!provider) return reply({ error: 'Fournisseur de paiement non reconnu.' }, 400)

  const secret = webhookSecretFor(provider)
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!secret || !supabaseUrl || !serviceKey) {
    logEvent('error', requestId, { provider, reason: 'webhook_not_configured' })
    return reply({ error: 'Service webhook non configuré.' }, 503)
  }

  const rawBody = await request.text()
  if (new TextEncoder().encode(rawBody).length > 65536) return reply({ error: 'Requête trop volumineuse.' }, 413)

  const validSignature = provider === 'fedapay'
    ? await verifyFedaPaySignature(rawBody, request.headers.get('X-FEDAPAY-SIGNATURE'), secret)
    : provider === 'wave'
      ? await verifyWaveSignature(rawBody, request.headers.get('Wave-Signature'), secret)
      : await verifyDirectHmacSignature(
        rawBody,
        request.headers.get('x-token') ?? request.headers.get('x-kkiapay-signature') ?? request.headers.get('x-payment-signature'),
        secret,
      )

  if (!validSignature) {
    logEvent('warn', requestId, { provider, reason: 'invalid_signature' })
    return reply({ error: 'Signature webhook invalide.' }, 401)
  }

  let rawJson: Record<string, unknown>
  try {
    rawJson = JSON.parse(rawBody) as Record<string, unknown>
  } catch {
    return reply({ error: 'Corps JSON invalide.' }, 400)
  }

  const parsed = parseWebhookPayload(provider, rawJson)
  if (!parsed || !parsed.eventId || !parsed.providerReference) {
    return reply({ error: 'Événement webhook incomplet.' }, 400)
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

  // Idempotence: enregistrer l'événement avant traitement.
  const { error: insertError } = await admin.schema('private').from('payment_webhook_events').insert({
    provider,
    event_id: parsed.eventId,
    event_type: parsed.eventType,
    provider_reference: parsed.providerReference,
    status: parsed.approved ? 'received' : 'ignored',
  })

  if (insertError) {
    if (insertError.code === '23505') {
      logEvent('info', requestId, { provider, event_id: parsed.eventId, status: 'duplicate' })
      return reply({ received: true, duplicate: true }, 200)
    }
    logEvent('error', requestId, { provider, event_id: parsed.eventId, reason: 'event_log_failed' })
    return reply({ error: 'Traitement indisponible.' }, 503)
  }

  if (!parsed.approved) {
    logEvent('info', requestId, { provider, event_id: parsed.eventId, event_type: parsed.eventType, status: 'ignored' })
    return reply({ received: true, ignored: true }, 200)
  }

  if (!uuidPattern.test(parsed.userId) || !uuidPattern.test(parsed.workId) || !currencies.has(parsed.currency) || parsed.amount <= 0) {
    await admin.schema('private').from('payment_webhook_events').update({ status: 'failed', error_code: 'invalid_metadata', processed_at: new Date().toISOString() }).eq('provider', provider).eq('event_id', parsed.eventId)
    logEvent('warn', requestId, { provider, event_id: parsed.eventId, reason: 'invalid_metadata' })
    return reply({ error: 'Métadonnées de commande invalides.' }, 422)
  }

  const { error: rpcError } = await admin.rpc('complete_provider_purchase', {
    p_user_id: parsed.userId,
    p_work_id: parsed.workId,
    p_currency: parsed.currency,
    p_provider: provider,
    p_provider_reference: parsed.providerReference,
    p_payment_channel: parsed.channel,
    p_paid_amount: parsed.amount,
  })

  if (rpcError) {
    await admin.schema('private').from('payment_webhook_events').update({ status: 'failed', error_code: 'fulfillment_failed', processed_at: new Date().toISOString() }).eq('provider', provider).eq('event_id', parsed.eventId)
    logEvent('error', requestId, { provider, event_id: parsed.eventId, reason: 'fulfillment_failed' })
    return reply({ error: 'Confirmation de commande échouée.' }, 500)
  }

  await admin.schema('private').from('payment_webhook_events').update({ status: 'processed', processed_at: new Date().toISOString() }).eq('provider', provider).eq('event_id', parsed.eventId)
  logEvent('info', requestId, { provider, event_id: parsed.eventId, status: 'processed' })
  return reply({ received: true, processed: true }, 200)
})
