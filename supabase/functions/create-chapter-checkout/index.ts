import { withCors } from '../_shared/cors.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = { 'Cache-Control': 'no-store' }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const currencies = new Set(['XOF', 'NGN', 'KES', 'EUR', 'USD'])

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}

Deno.serve(withCors(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)
  if (Number(request.headers.get('Content-Length') ?? 0) > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)
  if ((Deno.env.get('PAYMENT_PROVIDER') ?? 'simulated') !== 'simulated' || Deno.env.get('ALLOW_SIMULATED_PAYMENTS') !== 'true') {
    return reply({ error: 'Les achats simulés ne sont pas activés.' }, 503)
  }

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const bearer = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!url || !serviceKey) return reply({ error: 'Service d’achat indisponible.' }, 503)
  if (!bearer || bearer.startsWith('sb_publishable_')) return reply({ error: 'Connectez-vous pour continuer.' }, 401)

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: auth, error: authError } = await admin.auth.getUser(bearer)
  if (authError || !auth.user) return reply({ error: 'Connectez-vous pour continuer.' }, 401)

  let body: { chapter_id?: unknown; currency?: unknown }
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)
    body = JSON.parse(raw)
  } catch { return reply({ error: 'Requête invalide.' }, 400) }
  if (typeof body.chapter_id !== 'string' || !uuidPattern.test(body.chapter_id)) return reply({ error: 'Chapitre introuvable.' }, 404)
  if (typeof body.currency !== 'string' || !currencies.has(body.currency)) return reply({ error: 'Devise non disponible.' }, 400)

  const { data, error } = await admin.rpc('complete_simulated_chapter_purchase', {
    p_user_id: auth.user.id, p_chapter_id: body.chapter_id, p_currency: body.currency,
  })
  if (error) {
    if (error.message.includes('self_purchase_not_allowed')) return reply({ error: 'Vous ne pouvez pas acheter votre propre œuvre.' }, 403)
    if (error.message.includes('chapter_is_free')) return reply({ error: 'Ce chapitre est déjà accessible gratuitement.' }, 409)
    if (error.message.includes('chapter_unavailable')) return reply({ error: 'Ce chapitre n’est plus disponible.' }, 404)
    if (error.message.includes('price_unavailable')) return reply({ error: 'Aucun prix n’est défini dans cette devise.' }, 400)
    return reply({ error: 'L’achat simulé du chapitre n’a pas abouti. Réessayez.' }, 503)
  }
  return reply({ ...data, simulation_notice: 'Simulation uniquement : aucun paiement réel n’a été effectué.' })
}))
