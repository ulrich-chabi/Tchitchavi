import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function verifyStripeSignature(rawBody: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(
    header.split(',').map((entry) => {
      const idx = entry.indexOf('=')
      return idx > 0 ? [entry.slice(0, idx).trim(), entry.slice(idx + 1).trim()] : ['', '']
    }),
  )
  const timestamp = Number(parts.t)
  const v1 = parts.v1
  if (!Number.isFinite(timestamp) || !v1) return false
  // Replay protection: 5-minute tolerance window
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) return false
  const expected = await computeHmacSha256Hex(secret, `${timestamp}.${rawBody}`)
  return timingSafeEqualHex(expected, v1)
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Méthode non autorisée.' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const webhookSecret = (Deno.env.get('PAYMENT_WEBHOOK_SECRET') ?? '').trim()
    const provider = (Deno.env.get('PAYMENT_PROVIDER') ?? '').trim().toLowerCase()

    if (!supabaseUrl || !serviceRoleKey || !webhookSecret || !provider) {
      return jsonResponse({ error: 'Webhook paiement non activé.' }, 503)
    }

    const rawBody = await req.text()
    const stripeSig = req.headers.get('stripe-signature') ?? ''
    const genericSig = req.headers.get('x-webhook-signature') ?? ''

    let verified = false
    if (provider === 'stripe' && stripeSig) {
      verified = await verifyStripeSignature(rawBody, stripeSig, webhookSecret)
    } else if (genericSig) {
      const expected = await computeHmacSha256Hex(webhookSecret, rawBody)
      verified = timingSafeEqualHex(expected, genericSig)
    }

    if (!verified) {
      return jsonResponse({ error: 'Signature webhook invalide.' }, 401)
    }

    const event = JSON.parse(rawBody) as {
      type?: string
      data?: {
        object?: {
          id?: string
          payment_status?: string
          amount_total?: number
          currency?: string
          metadata?: {
            user_id?: string
            work_id?: string
            chapter_id?: string
            purchase_kind?: string
            promo_code_id?: string
            payment_method?: string
          }
        }
      }
    }

    if (event.type !== 'checkout.session.completed') {
      return jsonResponse({ received: true, ignored: true })
    }

    const session = event.data?.object
    const meta = session?.metadata
    const purchaseKind = meta?.purchase_kind === 'bundle' ? 'bundle' : 'chapter'
    const chapterId = meta?.chapter_id && UUID_PATTERN.test(meta.chapter_id) ? meta.chapter_id : null
    const promoCodeId = meta?.promo_code_id && UUID_PATTERN.test(meta.promo_code_id) ? meta.promo_code_id : null

    if (
      session?.payment_status !== 'paid' ||
      !session.id ||
      !meta?.user_id ||
      !UUID_PATTERN.test(meta.user_id) ||
      !meta.work_id ||
      !UUID_PATTERN.test(meta.work_id) ||
      (purchaseKind === 'chapter' && !chapterId)
    ) {
      return jsonResponse({ error: 'Métadonnées de paiement incomplètes.' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Idempotent check keyed on provider_reference or existing paid entitlement
    const { data: existingRef } = await admin
      .from('purchases')
      .select('id')
      .eq('provider', provider)
      .eq('provider_reference', session.id)
      .maybeSingle()

    if (existingRef) {
      return jsonResponse({ received: true, duplicate: true })
    }

    const existingQuery = admin
      .from('purchases')
      .select('id')
      .eq('user_id', meta.user_id)
      .eq('work_id', meta.work_id)
      .eq('status', 'paid')

    const { data: existingItem } =
      purchaseKind === 'bundle'
        ? await existingQuery.is('chapter_id', null).maybeSingle()
        : await existingQuery.eq('chapter_id', chapterId!).maybeSingle()

    if (existingItem) {
      return jsonResponse({ received: true, duplicate: true })
    }

    const currency = (session.currency ?? 'XOF').toUpperCase()
    const { error: insErr } = await admin.from('purchases').insert({
      user_id: meta.user_id,
      work_id: meta.work_id,
      chapter_id: purchaseKind === 'bundle' ? null : chapterId,
      purchase_kind: purchaseKind,
      promo_code_id: promoCodeId,
      status: 'paid',
      amount_cents: Math.max(0, Math.round(session.amount_total ?? 0)),
      currency: currency === 'EUR' || currency === 'USD' ? currency : 'XOF',
      payment_method: meta.payment_method || 'card',
      provider,
      provider_reference: session.id,
      paid_at: new Date().toISOString(),
    })

    if (insErr) {
      console.error('payment-webhook insert error:', insErr)
      return jsonResponse({ error: 'Échec enregistrement achat.' }, 500)
    }

    if (promoCodeId) {
      await admin.schema('private').rpc('increment_promo_code_use', { p_promo_code_id: promoCodeId })
    }

    return jsonResponse({ received: true, unlocked: true, purchase_kind: purchaseKind })
  } catch (err) {
    console.error('payment-webhook error:', err)
    return jsonResponse({ error: 'Erreur traitement webhook.' }, 500)
  }
})
