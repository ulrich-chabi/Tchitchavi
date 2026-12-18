import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.toLowerCase().startsWith('bearer ')) return null
  const token = auth.slice(7).trim()
  if (!token || token.startsWith('sb_publishable_') || token.startsWith('sb_secret_')) return null
  return token
}

const VALID_CURRENCIES = new Set(['EUR', 'USD', 'XOF'])
const VALID_METHODS = new Set(['card', 'paypal', 'apple', 'google'])

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Méthode non autorisée.' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Configuration serveur manquante.' }, 500)
    }

    const token = extractBearerToken(req)
    if (!token) {
      return jsonResponse({ error: 'Connexion requise pour finaliser ce paiement test.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: authError } = await admin.auth.getUser(token)
    if (authError || !userData?.user?.id) {
      return jsonResponse({ error: 'Session expirée ou invalide. Reconnectez-vous.' }, 401)
    }
    const userId = userData.user.id

    const body = (await req.json().catch(() => null)) as {
      action?: 'checkout' | 'cancel_subscription'
      work_id?: string
      currency?: string
      payment_method?: string
    } | null

    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    if (!workId) {
      return jsonResponse({ error: 'Œuvre non spécifiée.' }, 400)
    }

    if (body?.action === 'cancel_subscription') {
      const { error: cancelError } = await admin
        .from('subscriptions')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('work_id', workId)
        .eq('status', 'active')

      if (cancelError) {
        return jsonResponse({ error: 'Impossible de résilier cet abonnement.' }, 400)
      }
      return jsonResponse({ ok: true, action: 'cancelled', work_id: workId })
    }

    const currency = VALID_CURRENCIES.has(body?.currency ?? '') ? body!.currency! : 'EUR'
    const paymentMethod = VALID_METHODS.has(body?.payment_method ?? '') ? body!.payment_method! : 'card'

    // Authoritative server-side price lookup (P03 — never trust client amount!)
    const { data: work, error: workError } = await admin
      .from('works')
      .select('id, title, status, pricing_model, price_cents, subscription_cadence')
      .eq('id', workId)
      .maybeSingle()

    if (workError || !work || work.status !== 'published') {
      return jsonResponse({ error: 'Cette œuvre n’est pas disponible à l’achat.' }, 404)
    }

    if (work.pricing_model === 'free' || work.price_cents <= 0) {
      return jsonResponse({ ok: true, mode: 'free', work_id: work.id })
    }

    const ref = `sbx_${work.pricing_model === 'subscription' ? 'sub' : 'pay'}_${crypto.randomUUID().slice(0, 12)}`

    if (work.pricing_model === 'subscription') {
      const { data: existingSub } = await admin
        .from('subscriptions')
        .select('id')
        .eq('user_id', userId)
        .eq('work_id', work.id)
        .eq('status', 'active')
        .maybeSingle()

      if (existingSub) {
        return jsonResponse({
          ok: true,
          already_active: true,
          mode: 'subscription',
          work_id: work.id,
        })
      }

      const periodEnd = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString()
      const { data: inserted, error: subErr } = await admin
        .from('subscriptions')
        .insert({
          user_id: userId,
          work_id: work.id,
          status: 'active',
          cadence: work.subscription_cadence,
          price_cents: work.price_cents,
          locked_price_cents: work.price_cents,
          currency,
          payment_method: paymentMethod,
          provider: 'sandbox',
          provider_reference: ref,
          current_period_start: new Date().toISOString(),
          current_period_end: periodEnd,
          is_demo: true,
        })
        .select('id, status, cadence, price_cents, locked_price_cents, current_period_end')
        .single()

      if (subErr) {
        console.error('subscription insert error:', subErr)
        return jsonResponse({ error: 'Échec de création de l’abonnement test.' }, 500)
      }

      return jsonResponse({
        ok: true,
        mode: 'subscription',
        provider: 'sandbox',
        work_id: work.id,
        subscription: inserted,
      })
    }

    // One-time purchase
    const { data: existingPurchase } = await admin
      .from('purchases')
      .select('id')
      .eq('user_id', userId)
      .eq('work_id', work.id)
      .eq('status', 'paid')
      .maybeSingle()

    if (existingPurchase) {
      return jsonResponse({
        ok: true,
        already_unlocked: true,
        mode: 'purchase',
        work_id: work.id,
      })
    }

    const { data: inserted, error: buyErr } = await admin
      .from('purchases')
      .insert({
        user_id: userId,
        work_id: work.id,
        status: 'paid',
        amount_cents: work.price_cents,
        currency,
        payment_method: paymentMethod,
        provider: 'sandbox',
        provider_reference: ref,
        is_demo: true,
        paid_at: new Date().toISOString(),
      })
      .select('id, status, amount_cents, currency, paid_at')
      .single()

    if (buyErr) {
      console.error('purchase insert error:', buyErr)
      return jsonResponse({ error: 'Échec d’enregistrement de l’achat test.' }, 500)
    }

    return jsonResponse({
      ok: true,
      mode: 'purchase',
      provider: 'sandbox',
      work_id: work.id,
      purchase: inserted,
    })
  } catch (err) {
    console.error('checkout-sandbox error:', err)
    return jsonResponse({ error: 'Erreur interne lors du paiement test.' }, 500)
  }
})
