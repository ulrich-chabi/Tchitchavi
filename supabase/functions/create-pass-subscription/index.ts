import { corsHeaders } from 'npm:@supabase/supabase-js/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = { ...corsHeaders, 'Cache-Control': 'no-store' }
const currencies = new Set(['XOF', 'NGN', 'KES', 'EUR', 'USD'])
function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)
  if ((Deno.env.get('PAYMENT_PROVIDER') ?? 'simulated') !== 'simulated' || Deno.env.get('ALLOW_SIMULATED_PAYMENTS') !== 'true') {
    return reply({ error: 'Le Pass simulé n’est pas activé sur cet environnement.' }, 503)
  }
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const bearer = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!supabaseUrl || !serviceKey) return reply({ error: 'Service de paiement indisponible.' }, 503)
  if (!bearer || bearer.startsWith('sb_publishable_')) return reply({ error: 'Connectez-vous pour continuer.' }, 401)
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: userData, error: userError } = await admin.auth.getUser(bearer)
  if (userError || !userData.user) return reply({ error: 'Connectez-vous pour continuer.' }, 401)

  let body: { currency?: unknown }
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > 1024) return reply({ error: 'Requête trop volumineuse.' }, 413)
    body = JSON.parse(raw)
  } catch { return reply({ error: 'Requête invalide.' }, 400) }
  if (typeof body.currency !== 'string' || !currencies.has(body.currency)) return reply({ error: 'Devise non disponible.' }, 400)
  const { data, error } = await admin.rpc('start_simulated_reading_pass', { p_currency: body.currency })
  if (error) {
    if (error.message.includes('authentication_required')) return reply({ error: 'Connectez-vous pour continuer.' }, 401)
    if (error.message.includes('pass_price_unavailable')) return reply({ error: 'Aucun prix de démonstration n’est défini pour cette devise.' }, 400)
    return reply({ error: 'Le Pass simulé n’a pas pu être activé. Réessayez.' }, 503)
  }
  return reply({ ...data, provider: 'simulated', simulation_notice: 'Simulation uniquement : aucun paiement réel n’a été effectué.' })
})
