import { withCors } from '../_shared/cors.ts'
import { createFedaPayCheckout, createWaveCheckout } from '../_shared/payments.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = { 'Cache-Control': 'no-store' }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const currencies = new Set(['XOF', 'NGN', 'KES', 'EUR', 'USD'])

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

Deno.serve(withCors(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)
  const contentLength = Number(request.headers.get('Content-Length') ?? 0)
  if (contentLength > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)

  const provider = (Deno.env.get('PAYMENT_PROVIDER') ?? 'simulated').toLowerCase()
  const isSimulated = provider === 'simulated'
  const isLiveGateway = provider === 'fedapay' || provider === 'wave'

  if (!isSimulated && !isLiveGateway) {
    return reply({ error: 'Fournisseur de paiement non pris en charge sur cet environnement.' }, 503)
  }
  if (isSimulated && Deno.env.get('ALLOW_SIMULATED_PAYMENTS') !== 'true') {
    return reply({ error: 'Le paiement simulé n’est pas activé sur cet environnement.' }, 503)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const authorization = request.headers.get('Authorization')
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!supabaseUrl || !serviceKey) return reply({ error: 'Service de paiement indisponible.' }, 503)
  if (!bearer || bearer.startsWith('sb_publishable_')) return reply({ error: 'Connectez-vous pour continuer.' }, 401)

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: userData, error: userError } = await admin.auth.getUser(bearer)
  const user = userError ? null : userData.user
  if (!user) return reply({ error: 'Connectez-vous pour continuer.' }, 401)

  let body: { work_id?: unknown; currency?: unknown }
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)
    body = JSON.parse(raw)
  } catch {
    return reply({ error: 'Requête invalide.' }, 400)
  }
  if (typeof body.work_id !== 'string' || !uuidPattern.test(body.work_id)) return reply({ error: 'Œuvre introuvable.' }, 404)
  if (typeof body.currency !== 'string' || !currencies.has(body.currency)) return reply({ error: 'Devise non disponible.' }, 400)

  if (isLiveGateway) {
    const siteUrl = (Deno.env.get('PUBLIC_SITE_URL') ?? '').replace(/\/$/, '')
    if (!siteUrl.startsWith('https://')) {
      return reply({ error: 'L’URL HTTPS de retour du site n’est pas configurée.' }, 503)
    }

    const { data: work, error: workError } = await admin
      .from('works')
      .select('id,title,price,status,is_demo,creator_id')
      .eq('id', body.work_id)
      .maybeSingle()
    if (workError || !work || work.status !== 'published' || work.is_demo) {
      return reply({ error: 'Cette œuvre n’est pas disponible à l’achat.' }, 404)
    }
    if (work.creator_id) {
      const { data: ownCreator } = await admin.from('creators').select('id').eq('id', work.creator_id).eq('profile_id', user.id).maybeSingle()
      if (ownCreator) return reply({ error: 'Vous ne pouvez pas acheter votre propre œuvre.' }, 403)
    }
    const { data: existingPurchases } = await admin
      .from('purchases')
      .select('id,chapter_id')
      .eq('user_id', user.id)
      .eq('work_id', work.id)
      .eq('status', 'paid')
    if (existingPurchases?.some((row) => row.chapter_id === null)) {
      return reply({ status: 'paid', provider, already_owned: true, amount: work.price, currency: body.currency })
    }
    if (existingPurchases?.some((row) => row.chapter_id !== null)) {
      return reply({ error: 'Vous avez déjà acheté des chapitres de cette œuvre. Achetez les chapitres restants séparément pour éviter de payer deux fois.' }, 409)
    }

    const { data: priceRow } = await admin.from('work_prices').select('amount').eq('work_id', work.id).eq('currency', body.currency).maybeSingle()
    const amount = priceRow?.amount ?? (body.currency === 'XOF' ? work.price : null)
    if (!amount || amount <= 0) {
      return reply({ error: 'Aucun prix n’est défini dans cette devise.' }, 400)
    }

    const returnUrl = `${siteUrl}/?paiement=retour`
    const cancelUrl = `${siteUrl}/?paiement=annule`
    try {
      const session = provider === 'fedapay'
        ? await createFedaPayCheckout({ userId: user.id, userEmail: user.email ?? '', workId: work.id, workTitle: work.title, amount, currency: body.currency, returnUrl, cancelUrl })
        : await createWaveCheckout({ userId: user.id, userEmail: user.email ?? '', workId: work.id, workTitle: work.title, amount, currency: body.currency, returnUrl, cancelUrl })
      return reply({
        status: 'pending',
        provider: session.provider,
        provider_reference: session.providerReference,
        checkout_url: session.checkoutUrl,
        amount,
        currency: body.currency,
      })
    } catch (error) {
      if (error instanceof Error && error.message === 'currency_not_supported_by_provider') {
        return reply({ error: 'Ce moyen de paiement prend uniquement en charge le franc CFA (XOF).' }, 400)
      }
      return reply({ error: 'Le service de paiement externe est indisponible. Réessayez.' }, 503)
    }
  }

  const { data, error } = await admin.rpc('complete_simulated_purchase', {
    p_user_id: user.id,
    p_work_id: body.work_id,
    p_currency: body.currency,
  })
  if (error) {
    if (error.message.includes('self_purchase_not_allowed')) return reply({ error: 'Vous ne pouvez pas acheter votre propre œuvre.' }, 403)
    if (error.message.includes('work_unavailable')) return reply({ error: 'Cette œuvre n’est pas disponible à l’achat.' }, 404)
    if (error.message.includes('price_unavailable')) return reply({ error: 'Aucun prix de démonstration n’est défini dans cette devise.' }, 400)
    if (error.message.includes('chapter_purchase_exists')) return reply({ error: 'Vous avez déjà acheté des chapitres de cette œuvre. Achetez les chapitres restants séparément pour éviter de payer deux fois.' }, 409)
    return reply({ error: 'Le paiement simulé n’a pas abouti. Réessayez.' }, 503)
  }

  let creditApplied = 0
  if (typeof data?.purchase_id === 'string') {
    const { data: purchase, error: purchaseError } = await admin.from('purchases').select('credit_applied').eq('id', data.purchase_id).eq('user_id', user.id).maybeSingle()
    if (purchaseError) return reply({ error: 'L’achat a été enregistré, mais le crédit n’a pas pu être confirmé. Vérifiez votre bibliothèque avant de recommencer.' }, 503)
    creditApplied = purchase?.credit_applied ?? 0
  }
  return reply({ ...data, credit_applied: creditApplied, simulation_notice: 'Simulation uniquement : aucun paiement réel n’a été effectué.' })
}))
