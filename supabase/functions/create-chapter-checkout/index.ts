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

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.toLowerCase().startsWith('bearer ')) return null
  const token = auth.slice(7).trim()
  if (!token || token.startsWith('sb_publishable_') || token.startsWith('sb_secret_')) return null
  return token
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const VALID_CURRENCIES = new Set(['XOF', 'EUR', 'USD'])
const VALID_METHODS = new Set(['card', 'paypal', 'apple', 'google'])

function extractClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp.slice(0, 128)
  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp.slice(0, 128)
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded.slice(0, 128)
  return 'unknown'
}

function convertMinorAmount(amount: number, fromCurrency: string, toCurrency: string): number {
  if (amount <= 0) return 0
  if (fromCurrency === toCurrency) return amount
  let amountXof = amount
  if (fromCurrency === 'EUR') amountXof = (amount / 100) * 655.957
  else if (fromCurrency === 'USD') amountXof = (amount / 100) * 605

  if (toCurrency === 'XOF') return Math.max(1, Math.round(amountXof / 50) * 50 || Math.round(amountXof))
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
      return jsonResponse({ error: 'Configuration serveur incomplète.' }, 500)
    }

    const token = extractBearerToken(req)
    if (!token) {
      return jsonResponse({ error: 'Connexion requise pour acheter ce chapitre.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: authError } = await admin.auth.getUser(token)
    if (authError || !userData?.user?.id) {
      return jsonResponse({ error: 'Session expirée ou invalide. Veuillez vous reconnecter.' }, 401)
    }
    const userId = userData.user.id

    // Double rate limit checkout attempts: User ID (20/min) + Client IP (30/min) — OWASP 2025 / P10
    const clientIp = extractClientIp(req)
    const [userRateKey, ipRateKey] = await Promise.all([
      sha256Hex(`checkout:user:${userId}`),
      sha256Hex(`checkout:ip:${clientIp}`),
    ])
    const [{ data: withinUserLimit }, { data: withinIpLimit }] = await Promise.all([
      admin.schema('private').rpc('consume_edge_rate_limit', {
        p_key_hash: userRateKey,
        p_limit: 20,
        p_window_seconds: 60,
      }),
      admin.schema('private').rpc('consume_edge_rate_limit', {
        p_key_hash: ipRateKey,
        p_limit: 30,
        p_window_seconds: 60,
      }),
    ])
    if (withinUserLimit === false || withinIpLimit === false) {
      return jsonResponse({ error: 'Trop de tentatives. Patientez quelques instants.' }, 429)
    }

    const body = (await req.json().catch(() => null)) as {
      work_id?: string
      chapter_id?: string
      currency?: string
      payment_method?: string
      waive_withdrawal?: boolean
      return_url?: string
    } | null

    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const chapterId = typeof body?.chapter_id === 'string' ? body.chapter_id.trim() : ''

    if (!UUID_PATTERN.test(workId) || !UUID_PATTERN.test(chapterId)) {
      return jsonResponse({ error: 'Identifiant de série ou de chapitre invalide.' }, 400)
    }

    if (body?.waive_withdrawal !== true) {
      return jsonResponse(
        { error: 'Veuillez confirmer votre accord d’accès numérique immédiat avant de poursuivre.' },
        400,
      )
    }

    // Authoritative server-side chapter, work & creator lookup (P03)
    const { data: chapter, error: chErr } = await admin
      .from('work_chapters')
      .select(
        'id, work_id, chapter_number, title, status, is_free, price_amount, price_currency, plate_count, works!inner(id, title, status, creator_id, creators!inner(profile_id))',
      )
      .eq('id', chapterId)
      .eq('work_id', workId)
      .maybeSingle()

    const parentWork = (Array.isArray(chapter?.works) ? chapter.works[0] : chapter?.works) as
      | {
          id: string
          title: string
          status: string
          creator_id: string
          creators?: { profile_id?: string | null } | Array<{ profile_id?: string | null }>
        }
      | undefined
    const creatorRec = Array.isArray(parentWork?.creators) ? parentWork?.creators[0] : parentWork?.creators
    const creatorProfileId = creatorRec?.profile_id ?? null

    if (chErr || !chapter || parentWork?.status !== 'published' || chapter.status !== 'published') {
      return jsonResponse({ error: 'Ce chapitre n’est pas disponible à l’achat.' }, 404)
    }

    if (creatorProfileId && creatorProfileId === userId) {
      return jsonResponse(
        { error: 'Vous êtes le créateur de cette série : vos chapitres vous sont déjà accessibles.' },
        400,
      )
    }

    if ((chapter.plate_count ?? 0) <= 0) {
      return jsonResponse(
        { error: 'Ce chapitre ne contient aucune planche publiée et ne peut pas être acheté.' },
        400,
      )
    }

    const baseAmount = chapter.price_amount ?? 0
    const baseCurrency = chapter.price_currency ?? 'XOF'
    if (chapter.is_free || baseAmount <= 0) {
      return jsonResponse({ ok: true, mode: 'free', work_id: workId, chapter_id: chapter.id })
    }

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

    const paymentCurrency = VALID_CURRENCIES.has(body?.currency ?? '') ? body!.currency! : baseCurrency
    const paymentMethod = VALID_METHODS.has(body?.payment_method ?? '') ? body!.payment_method! : 'card'
    const chargedAmount = convertMinorAmount(baseAmount, baseCurrency, paymentCurrency)

    // Strict Production Gate (P04): NEVER create simulated purchases.
    // Live merchant checkout activates automatically once PAYMENT_PROVIDER + merchant secret are configured.
    const provider = (Deno.env.get('PAYMENT_PROVIDER') ?? '').trim().toLowerCase()
    const merchantSecret = (Deno.env.get('PAYMENT_MERCHANT_SECRET_KEY') ?? '').trim()

    if (!provider || !merchantSecret) {
      return jsonResponse(
        {
          code: 'PAYMENT_NOT_ACTIVE',
          error:
            'Le paiement en ligne est en cours d’activation par Web Label. Aucun débit n’a été effectué ; les chapitres gratuits restent immédiatement accessibles.',
        },
        503,
      )
    }

    // Stripe Checkout Live integration when configured via secrets
    if (provider === 'stripe') {
      const origin = (Deno.env.get('PUBLIC_SITE_URL') ?? 'https://tchitchavi.vercel.app').replace(/\/+$/, '')
      const safeReturn =
        typeof body?.return_url === 'string' &&
        body.return_url.startsWith('/') &&
        !body.return_url.startsWith('//') &&
        body.return_url.length <= 240
          ? body.return_url
          : `/lire/${workId}`

      const form = new URLSearchParams()
      form.set('mode', 'payment')
      form.set('success_url', `${origin}${safeReturn}${safeReturn.includes('?') ? '&' : '?'}achat=ok`)
      form.set('cancel_url', `${origin}${safeReturn}`)
      form.set('client_reference_id', `${userId}:${workId}:${chapter.id}`)
      form.set('metadata[user_id]', userId)
      form.set('metadata[work_id]', workId)
      form.set('metadata[chapter_id]', chapter.id)
      form.set('metadata[payment_method]', paymentMethod)
      form.set('line_items[0][quantity]', '1')
      form.set('line_items[0][price_data][currency]', paymentCurrency.toLowerCase())
      form.set('line_items[0][price_data][unit_amount]', String(chargedAmount))
      form.set(
        'line_items[0][price_data][product_data][name]',
        `${parentWork.title} — CH.${String(chapter.chapter_number).padStart(2, '0')} (${chapter.title})`,
      )

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${merchantSecret}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      })

      const stripeData = (await stripeRes.json().catch(() => null)) as { url?: string; error?: { message?: string } } | null
      if (!stripeRes.ok || !stripeData?.url) {
        console.error('Stripe checkout session error:', stripeData?.error?.message)
        return jsonResponse({ error: 'Impossible d’initialiser la session de paiement sécurisée.' }, 502)
      }

      return jsonResponse({
        ok: true,
        mode: 'redirect',
        checkout_url: stripeData.url,
        work_id: workId,
        chapter_id: chapter.id,
      })
    }

    return jsonResponse(
      {
        code: 'PAYMENT_NOT_ACTIVE',
        error: 'Prestataire de paiement configuré non pris en charge. Contactez le support Web Label.',
      },
      503,
    )
  } catch (err) {
    console.error('create-chapter-checkout error:', err)
    return jsonResponse({ error: 'Erreur interne lors de l’initialisation du paiement.' }, 500)
  }
})
