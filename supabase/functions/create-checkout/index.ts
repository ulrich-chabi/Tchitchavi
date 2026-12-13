import { corsHeaders } from 'npm:@supabase/supabase-js/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = { ...corsHeaders, 'Cache-Control': 'no-store' }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const currencies = new Set(['XOF', 'NGN', 'KES', 'EUR', 'USD'])

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)
  const contentLength = Number(request.headers.get('Content-Length') ?? 0)
  if (contentLength > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)

  if ((Deno.env.get('PAYMENT_PROVIDER') ?? 'simulated') !== 'simulated' || Deno.env.get('ALLOW_SIMULATED_PAYMENTS') !== 'true') {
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

  const { data, error } = await admin.rpc('complete_simulated_purchase', {
    p_user_id: user.id,
    p_work_id: body.work_id,
    p_currency: body.currency,
  })
  if (error) {
    if (error.message.includes('self_purchase_not_allowed')) return reply({ error: 'Vous ne pouvez pas acheter votre propre œuvre.' }, 403)
    if (error.message.includes('work_unavailable')) return reply({ error: 'Cette œuvre n’est pas disponible à l’achat.' }, 404)
    if (error.message.includes('price_unavailable')) return reply({ error: 'Aucun prix de démonstration n’est défini dans cette devise.' }, 400)
    return reply({ error: 'Le paiement simulé n’a pas abouti. Réessayez.' }, 503)
  }

  return reply({ ...data, simulation_notice: 'Simulation uniquement : aucun paiement réel n’a été effectué.' })
})
