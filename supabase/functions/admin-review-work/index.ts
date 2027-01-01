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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function extractClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp.slice(0, 128)
  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp.slice(0, 128)
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded.slice(0, 128)
  return 'unknown'
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.toLowerCase().startsWith('bearer ')) return null
  const token = auth.slice(7).trim()
  if (!token || token.startsWith('sb_publishable_') || token.startsWith('sb_secret_')) return null
  return token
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
      return jsonResponse({ error: 'Authentification Web Label requise.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: authErr } = await admin.auth.getUser(token)
    if (authErr || !userData?.user?.id) {
      return jsonResponse({ error: 'Session invalide.' }, 401)
    }

    // Strict server-side admin role verification (P03)
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle()

    if (profile?.role !== 'admin') {
      return jsonResponse({ error: 'Accès réservé à l’équipe de validation Web Label.' }, 403)
    }

    // Double rate limit admin moderation decisions: User ID (30/min) + Client IP (40/min) — OWASP 2025 / P10
    const clientIp = extractClientIp(req)
    const [userRateKey, ipRateKey] = await Promise.all([
      sha256Hex(`admin-review:user:${userData.user.id}`),
      sha256Hex(`admin-review:ip:${clientIp}`),
    ])
    const [{ data: withinUserLimit }, { data: withinIpLimit }] = await Promise.all([
      admin.schema('private').rpc('consume_edge_rate_limit', {
        p_key_hash: userRateKey,
        p_limit: 30,
        p_window_seconds: 60,
      }),
      admin.schema('private').rpc('consume_edge_rate_limit', {
        p_key_hash: ipRateKey,
        p_limit: 40,
        p_window_seconds: 60,
      }),
    ])
    if (withinUserLimit === false || withinIpLimit === false) {
      return jsonResponse({ error: 'Trop de requêtes de modération. Patientez quelques instants.' }, 429)
    }

    const body = (await req.json().catch(() => null)) as {
      work_id?: string
      decision?: 'approve' | 'reject'
      review_note?: string
    } | null

    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const decision = body?.decision
    const reviewNote = typeof body?.review_note === 'string' ? body.review_note.trim().slice(0, 1000) : ''

    if (!UUID_PATTERN.test(workId) || (decision !== 'approve' && decision !== 'reject')) {
      return jsonResponse({ error: 'Paramètres de validation invalides.' }, 400)
    }

    const { data: work } = await admin
      .from('works')
      .select('id, creator_id, status, first_approved_at, published_at')
      .eq('id', workId)
      .maybeSingle()

    if (!work) {
      return jsonResponse({ error: 'Œuvre introuvable.' }, 404)
    }

    const nowIso = new Date().toISOString()

    if (decision === 'approve') {
      const { data: updated, error: updErr } = await admin
        .from('works')
        .update({
          status: 'published',
          first_approved_at: work.first_approved_at ?? nowIso,
          published_at: work.published_at ?? nowIso,
          review_note: reviewNote || 'Validée par Web Label — les prochains chapitres paraîtront directement.',
          updated_at: nowIso,
        })
        .eq('id', workId)
        .select('id, title, status, first_approved_at, review_note')
        .single()

      if (updErr) {
        return jsonResponse({ error: 'Impossible de valider cette œuvre.' }, 500)
      }

      // Publish the creator's public profile automatically once their first work is approved
      if (work.creator_id) {
        await admin
          .from('creators')
          .update({ status: 'published', updated_at: nowIso })
          .eq('id', work.creator_id)
          .eq('status', 'draft')
      }

      // Ensure at least the first chapter WITH plates (fallback to first chapter) is published
      const { data: chapters } = await admin
        .from('work_chapters')
        .select('id, status, plate_count')
        .eq('work_id', workId)
        .order('chapter_number', { ascending: true })

      if (chapters && chapters.length > 0 && !chapters.some((c) => c.status === 'published')) {
        const chapterWithPlates = chapters.find((c) => (c.plate_count ?? 0) > 0) ?? chapters[0]
        await admin
          .from('work_chapters')
          .update({ status: 'published', updated_at: nowIso })
          .eq('id', chapterWithPlates.id)
      }

      return jsonResponse({ ok: true, work: updated })
    }

    const { data: updated, error: rejErr } = await admin
      .from('works')
      .update({
        status: 'rejected',
        review_note:
          reviewNote ||
          'Modifications demandées par Web Label avant première mise en ligne. Vérifiez vos planches et votre fiche.',
        updated_at: nowIso,
      })
      .eq('id', workId)
      .select('id, title, status, first_approved_at, review_note')
      .single()

    if (rejErr) {
      return jsonResponse({ error: 'Impossible de renvoyer cette œuvre.' }, 500)
    }

    return jsonResponse({ ok: true, work: updated })
  } catch (err) {
    console.error('admin-review-work error:', err)
    return jsonResponse({ error: 'Erreur interne lors de la validation.' }, 500)
  }
})
