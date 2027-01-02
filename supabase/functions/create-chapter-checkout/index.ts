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
const PROMO_CODE_PATTERN = /^[A-Z0-9_-]{3,24}$/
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

type PromoEvalResult =
  | {
      ok: true
      promoId: string
      code: string
      discountLabel: string
      discountAmount: number
      finalAmount: number
    }
  | { ok: false; error: string }

async function evaluatePromoCode(
  admin: ReturnType<typeof createClient>,
  params: {
    creatorId: string
    workId: string
    rawCode: string
    grossAmount: number
    paymentCurrency: string
  },
): Promise<PromoEvalResult> {
  const normalized = params.rawCode.trim().toUpperCase()
  if (!PROMO_CODE_PATTERN.test(normalized)) {
    return { ok: false, error: 'Format de code promo invalide.' }
  }

  const { data: promo, error } = await admin
    .from('promo_codes')
    .select('id, work_id, code, discount_type, discount_value, discount_currency, max_uses, uses_count, expires_at, active')
    .eq('creator_id', params.creatorId)
    .eq('code', normalized)
    .maybeSingle()

  if (error || !promo || !promo.active) {
    return { ok: false, error: 'Code promo introuvable ou inactif.' }
  }

  if (promo.work_id && promo.work_id !== params.workId) {
    return { ok: false, error: 'Ce code promo ne s’applique pas à cette série.' }
  }

  if (promo.expires_at && new Date(promo.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: 'Ce code promo a expiré.' }
  }

  if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) {
    return { ok: false, error: 'Ce code promo a atteint sa limite d’utilisations.' }
  }

  const minFloor = params.paymentCurrency === 'XOF' ? 50 : 50
  let discountAmount = 0
  let discountLabel = ''

  if (promo.discount_type === 'percent') {
    discountAmount = Math.round((params.grossAmount * promo.discount_value) / 100)
    discountLabel = `-${promo.discount_value} %`
  } else {
    discountAmount = convertMinorAmount(promo.discount_value, promo.discount_currency, params.paymentCurrency)
    discountLabel =
      promo.discount_currency === 'XOF'
        ? `-${promo.discount_value.toLocaleString('fr-FR')} F CFA`
        : promo.discount_currency === 'USD'
          ? `-$${(promo.discount_value / 100).toFixed(2)}`
          : `-${(promo.discount_value / 100).toFixed(2).replace('.', ',')} €`
  }

  if (discountAmount <= 0) {
    return { ok: false, error: 'Ce code promo ne peut pas s’appliquer à ce montant.' }
  }

  const finalAmount = Math.max(minFloor, params.grossAmount - discountAmount)
  const effectiveDiscount = Math.max(0, params.grossAmount - finalAmount)

  return {
    ok: true,
    promoId: promo.id,
    code: promo.code,
    discountLabel,
    discountAmount: effectiveDiscount,
    finalAmount,
  }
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

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const body = (await req.json().catch(() => null)) as {
      action?: 'checkout' | 'preview_promo'
      purchase_kind?: 'chapter' | 'bundle'
      work_id?: string
      chapter_id?: string
      currency?: string
      payment_method?: string
      promo_code?: string
      waive_withdrawal?: boolean
      return_url?: string
    } | null

    const action = body?.action === 'preview_promo' ? 'preview_promo' : 'checkout'
    const purchaseKind = body?.purchase_kind === 'bundle' ? 'bundle' : 'chapter'
    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const chapterId = typeof body?.chapter_id === 'string' ? body.chapter_id.trim() : ''
    const rawPromoCode = typeof body?.promo_code === 'string' ? body.promo_code.trim() : ''

    if (!UUID_PATTERN.test(workId)) {
      return jsonResponse({ error: 'Identifiant de série invalide.' }, 400)
    }
    if (purchaseKind === 'chapter' && !UUID_PATTERN.test(chapterId)) {
      return jsonResponse({ error: 'Identifiant de chapitre invalide.' }, 400)
    }

    // Optional token on preview_promo; mandatory on checkout
    const token = extractBearerToken(req)
    let userId: string | null = null
    if (token) {
      const { data: userData } = await admin.auth.getUser(token)
      if (userData?.user?.id) userId = userData.user.id
    }

    const clientIp = extractClientIp(req)

    if (action === 'preview_promo') {
      const rateChecks: Array<PromiseLike<{ data: unknown }>> = [
        admin.schema('private').rpc('consume_edge_rate_limit', {
          p_key_hash: await sha256Hex(`promo-preview:ip:${clientIp}`),
          p_limit: 30,
          p_window_seconds: 60,
        }),
      ]
      if (userId) {
        rateChecks.push(
          admin.schema('private').rpc('consume_edge_rate_limit', {
            p_key_hash: await sha256Hex(`promo-preview:user:${userId}`),
            p_limit: 30,
            p_window_seconds: 60,
          }),
        )
      }
      const limits = await Promise.all(rateChecks)
      if (limits.some((r) => r.data === false)) {
        return jsonResponse({ error: 'Trop de vérifications. Patientez quelques instants.' }, 429)
      }
      if (!rawPromoCode) {
        return jsonResponse({ error: 'Saisissez un code promo.' }, 400)
      }
    } else {
      if (!token || !userId) {
        return jsonResponse({ error: 'Connexion requise pour finaliser votre achat.' }, 401)
      }
      // Double rate limit checkout attempts: User ID (20/min) + Client IP (30/min) — OWASP 2025 / P10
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

      if (body?.waive_withdrawal !== true) {
        return jsonResponse(
          { error: 'Veuillez confirmer votre accord d’accès numérique immédiat avant de poursuivre.' },
          400,
        )
      }
    }

    // Authoritative server-side work + pricing lookup (P03)
    let creatorId = ''
    let creatorProfileId: string | null = null
    let itemTitle = ''
    let baseAmount = 0
    let baseCurrency = 'XOF'
    let resolvedChapterId: string | null = null

    if (purchaseKind === 'bundle') {
      const { data: work, error: wErr } = await admin
        .from('works')
        .select(
          'id, title, status, creator_id, bundle_enabled, bundle_price_amount, bundle_price_currency, creators!inner(profile_id)',
        )
        .eq('id', workId)
        .maybeSingle()

      const creatorRec = Array.isArray(work?.creators) ? work.creators[0] : work?.creators
      creatorProfileId = (creatorRec as { profile_id?: string | null } | undefined)?.profile_id ?? null

      if (wErr || !work || work.status !== 'published' || !work.bundle_enabled || (work.bundle_price_amount ?? 0) <= 0) {
        return jsonResponse({ error: 'Le pack intégral de cette série n’est pas disponible.' }, 404)
      }

      const { count: liveChapterCount } = await admin
        .from('work_chapters')
        .select('id', { count: 'exact', head: true })
        .eq('work_id', workId)
        .eq('status', 'published')
        .gt('plate_count', 0)

      if (!liveChapterCount || liveChapterCount <= 0) {
        return jsonResponse({ error: 'Cette série ne contient aucun chapitre publié disponible.' }, 400)
      }

      creatorId = work.creator_id
      itemTitle = `${work.title} · Pack Intégral (${liveChapterCount} chapitres)`
      baseAmount = work.bundle_price_amount
      baseCurrency = work.bundle_price_currency ?? 'XOF'
      resolvedChapterId = null
    } else {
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
      creatorProfileId = creatorRec?.profile_id ?? null

      if (chErr || !chapter || parentWork?.status !== 'published' || chapter.status !== 'published') {
        return jsonResponse({ error: 'Ce chapitre n’est pas disponible à l’achat.' }, 404)
      }

      if ((chapter.plate_count ?? 0) <= 0) {
        return jsonResponse(
          { error: 'Ce chapitre ne contient aucune planche publiée et ne peut pas être acheté.' },
          400,
        )
      }

      creatorId = parentWork.creator_id
      itemTitle = `${parentWork.title} · CH.${String(chapter.chapter_number).padStart(2, '0')} (${chapter.title})`
      baseAmount = chapter.is_free ? 0 : (chapter.price_amount ?? 0)
      baseCurrency = chapter.price_currency ?? 'XOF'
      resolvedChapterId = chapter.id
    }

    const paymentCurrency = VALID_CURRENCIES.has(body?.currency ?? '') ? body!.currency! : baseCurrency
    const grossAmount = convertMinorAmount(baseAmount, baseCurrency, paymentCurrency)

    // Evaluate promo code server-side if provided
    let promoId: string | null = null
    let finalAmount = grossAmount
    let discountAmount = 0
    let discountLabel: string | null = null
    let validatedCode: string | null = null

    if (rawPromoCode && grossAmount > 0) {
      const promoRes = await evaluatePromoCode(admin, {
        creatorId,
        workId,
        rawCode: rawPromoCode,
        grossAmount,
        paymentCurrency,
      })
      if (!promoRes.ok) {
        return jsonResponse({ ok: false, valid: false, error: promoRes.error }, action === 'preview_promo' ? 200 : 400)
      }
      promoId = promoRes.promoId
      finalAmount = promoRes.finalAmount
      discountAmount = promoRes.discountAmount
      discountLabel = promoRes.discountLabel
      validatedCode = promoRes.code
    }

    if (action === 'preview_promo') {
      return jsonResponse({
        ok: true,
        valid: Boolean(promoId),
        code: validatedCode,
        discount_label: discountLabel,
        original_amount: grossAmount,
        discount_amount: discountAmount,
        final_amount: finalAmount,
        currency: paymentCurrency,
      })
    }

    if (creatorProfileId && creatorProfileId === userId) {
      return jsonResponse(
        { error: 'Vous êtes le créateur de cette série : vos chapitres vous sont déjà accessibles.' },
        400,
      )
    }

    if (baseAmount <= 0) {
      return jsonResponse({
        ok: true,
        mode: 'free',
        work_id: workId,
        chapter_id: resolvedChapterId,
        purchase_kind: purchaseKind,
      })
    }

    // Idempotent check for already-unlocked item (or full work bundle already owned)
    const { data: existingPurchases } = await admin
      .from('purchases')
      .select('id, chapter_id')
      .eq('user_id', userId!)
      .eq('work_id', workId)
      .eq('status', 'paid')

    const alreadyHasBundle = (existingPurchases ?? []).some((p) => p.chapter_id === null)
    const alreadyHasChapter =
      purchaseKind === 'chapter' && (existingPurchases ?? []).some((p) => p.chapter_id === resolvedChapterId)

    if (alreadyHasBundle || alreadyHasChapter) {
      return jsonResponse({
        ok: true,
        already_unlocked: true,
        mode: 'chapter_purchase',
        work_id: workId,
        chapter_id: resolvedChapterId,
        purchase_kind: purchaseKind,
      })
    }

    const paymentMethod = VALID_METHODS.has(body?.payment_method ?? '') ? body!.payment_method! : 'card'

    // Strict Production Gate (P04): NEVER create simulated purchases.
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
      form.set('client_reference_id', `${userId}:${workId}:${resolvedChapterId ?? 'bundle'}`)
      form.set('metadata[user_id]', userId!)
      form.set('metadata[work_id]', workId)
      form.set('metadata[purchase_kind]', purchaseKind)
      if (resolvedChapterId) form.set('metadata[chapter_id]', resolvedChapterId)
      if (promoId) form.set('metadata[promo_code_id]', promoId)
      form.set('metadata[payment_method]', paymentMethod)
      form.set('line_items[0][quantity]', '1')
      form.set('line_items[0][price_data][currency]', paymentCurrency.toLowerCase())
      form.set('line_items[0][price_data][unit_amount]', String(finalAmount))
      form.set(
        'line_items[0][price_data][product_data][name]',
        validatedCode ? `${itemTitle} [Code ${validatedCode}]` : itemTitle,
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
        chapter_id: resolvedChapterId,
        purchase_kind: purchaseKind,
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
