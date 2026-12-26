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

const VALID_CURRENCIES = new Set(['XOF', 'EUR', 'USD'])
const VALID_METHODS = new Set(['card', 'paypal', 'apple', 'google'])

// Reference conversion helper (minor units for EUR/USD, whole francs for XOF)
function convertMinorAmount(amount: number, fromCurrency: string, toCurrency: string): number {
  if (amount <= 0) return 0
  if (fromCurrency === toCurrency) return amount
  // Convert source to XOF whole francs first
  let amountXof = amount
  if (fromCurrency === 'EUR') amountXof = (amount / 100) * 655.957
  else if (fromCurrency === 'USD') amountXof = (amount / 100) * 605

  if (toCurrency === 'XOF') return Math.max(1, Math.round(amountXof))
  if (toCurrency === 'EUR') return Math.max(1, Math.round((amountXof / 655.957) * 100))
  return Math.max(1, Math.round((amountXof / 605) * 100))
}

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
      return jsonResponse({ error: 'Connexion requise pour finaliser cet achat test.' }, 401)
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
      chapter_id?: string
      currency?: string
      payment_method?: string
    } | null

    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const chapterId = typeof body?.chapter_id === 'string' ? body.chapter_id.trim() : ''

    if (!workId) {
      return jsonResponse({ error: 'Œuvre non spécifiée.' }, 400)
    }

    if (body?.action === 'cancel_subscription') {
      await admin
        .from('subscriptions')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('work_id', workId)
        .eq('status', 'active')
      return jsonResponse({ ok: true, action: 'cancelled', work_id: workId })
    }

    if (!chapterId) {
      return jsonResponse({ error: 'Chapitre non spécifié pour cet achat.' }, 400)
    }

    // Authoritative server-side chapter & work lookup (P03 — never trust client amount!)
    const { data: chapter, error: chErr } = await admin
      .from('work_chapters')
      .select('id, work_id, title, status, is_free, price_amount, price_currency, works!inner(id, status)')
      .eq('id', chapterId)
      .eq('work_id', workId)
      .maybeSingle()

    const parentWork = Array.isArray(chapter?.works) ? chapter.works[0] : chapter?.works
    if (chErr || !chapter || parentWork?.status !== 'published' || chapter.status !== 'published') {
      return jsonResponse({ error: 'Ce chapitre n’est pas disponible à l’achat.' }, 404)
    }

    const baseAmount = chapter.price_amount ?? 0
    const baseCurrency = chapter.price_currency ?? 'XOF'
    if (chapter.is_free || baseAmount <= 0) {
      return jsonResponse({ ok: true, mode: 'free', work_id: workId, chapter_id: chapter.id })
    }

    const paymentCurrency = VALID_CURRENCIES.has(body?.currency ?? '') ? body!.currency! : baseCurrency
    const paymentMethod = VALID_METHODS.has(body?.payment_method ?? '') ? body!.payment_method! : 'card'
    const chargedAmount = convertMinorAmount(baseAmount, baseCurrency, paymentCurrency)

    // Idempotent check for already-unlocked chapter
    const { data: existingPurchase } = await admin
      .from('purchases')
      .select('id')
      .eq('user_id', userId)
      .eq('chapter_id', chapter.id)
      .eq('status', 'paid')
      .maybeSingle()

    if (existingPurchase) {
      return jsonResponse({
        ok: true,
        already_unlocked: true,
        mode: 'chapter_purchase',
        work_id: workId,
        chapter_id: chapter.id,
      })
    }

    const ref = `sbx_ch_${crypto.randomUUID().slice(0, 12)}`
    const { data: inserted, error: buyErr } = await admin
      .from('purchases')
      .insert({
        user_id: userId,
        work_id: workId,
        chapter_id: chapter.id,
        status: 'paid',
        amount_cents: chargedAmount,
        currency: paymentCurrency,
        payment_method: paymentMethod,
        provider: 'sandbox',
        provider_reference: ref,
        is_demo: true,
        paid_at: new Date().toISOString(),
      })
      .select('id, status, amount_cents, currency, chapter_id, paid_at')
      .single()

    if (buyErr) {
      console.error('chapter purchase insert error:', buyErr)
      return jsonResponse({ error: 'Échec d’enregistrement de l’achat test.' }, 500)
    }

    return jsonResponse({
      ok: true,
      mode: 'chapter_purchase',
      provider: 'sandbox',
      work_id: workId,
      chapter_id: chapter.id,
      purchase: inserted,
    })
  } catch (err) {
    console.error('checkout-sandbox error:', err)
    return jsonResponse({ error: 'Erreur interne lors du paiement test.' }, 500)
  }
})
