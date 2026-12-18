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

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const body = (await req.json().catch(() => null)) as { work_id?: string; chapter_number?: number } | null
    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const chapterNumber =
      typeof body?.chapter_number === 'number' && Number.isInteger(body.chapter_number) && body.chapter_number > 0
        ? body.chapter_number
        : 1

    if (!workId) {
      return jsonResponse({ error: 'Identifiant œuvre manquant.' }, 400)
    }

    // Optional user JWT verification
    let userId: string | null = null
    let isAdmin = false
    const token = extractBearerToken(req)
    if (token) {
      const { data: userData } = await admin.auth.getUser(token)
      if (userData?.user?.id) {
        userId = userData.user.id
        const { data: profile } = await admin
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle()
        isAdmin = profile?.role === 'admin'
      }
    }

    // Rate limit (60 req/min per user or IP)
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon'
    const rateKey = await sha256Hex(`chapter-pages:${userId ?? clientIp}`)
    const { data: withinLimit } = await admin.schema('private').rpc('consume_edge_rate_limit', {
      p_key_hash: rateKey,
      p_limit: 90,
      p_window_seconds: 60,
    })
    if (withinLimit === false) {
      return jsonResponse({ error: 'Trop de requêtes. Patientez quelques instants.' }, 429)
    }

    // Load work + creator owner
    const { data: work, error: workError } = await admin
      .from('works')
      .select('id, status, pricing_model, price_cents, creator_id, creators!inner(profile_id)')
      .eq('id', workId)
      .maybeSingle()

    if (workError || !work) {
      return jsonResponse({ error: 'Œuvre introuvable.' }, 404)
    }

    const creatorProfileId = Array.isArray(work.creators)
      ? (work.creators[0] as { profile_id?: string | null } | undefined)?.profile_id
      : (work.creators as { profile_id?: string | null } | null)?.profile_id
    const isOwner = Boolean(userId && creatorProfileId && creatorProfileId === userId)

    if (work.status !== 'published' && !isOwner && !isAdmin) {
      return jsonResponse({ error: 'Cette œuvre n’est pas encore publiée.' }, 403)
    }

    // Load requested chapter
    const { data: chapters } = await admin
      .from('work_chapters')
      .select('id, chapter_number, title, status, is_free')
      .eq('work_id', workId)
      .order('chapter_number', { ascending: true })

    const visibleChapters = (chapters ?? []).filter((ch) => ch.status === 'published' || isOwner || isAdmin)
    const chapter =
      visibleChapters.find((ch) => ch.chapter_number === chapterNumber) ?? visibleChapters[0] ?? null

    if (!chapter) {
      return jsonResponse({ allowed: true, chapter: null, pages: [] })
    }

    // Server-side entitlement check (P03)
    const isFreeWork = work.pricing_model === 'free' || work.price_cents <= 0
    let hasAccess = isOwner || isAdmin || isFreeWork || chapter.is_free

    if (!hasAccess && userId) {
      const [{ data: purchase }, { data: sub }] = await Promise.all([
        admin
          .from('purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('work_id', workId)
          .eq('status', 'paid')
          .limit(1)
          .maybeSingle(),
        admin
          .from('subscriptions')
          .select('id, current_period_end')
          .eq('user_id', userId)
          .eq('work_id', workId)
          .eq('status', 'active')
          .gt('current_period_end', new Date().toISOString())
          .limit(1)
          .maybeSingle(),
      ])
      if (purchase || sub) hasAccess = true
    }

    if (!hasAccess) {
      return jsonResponse({
        allowed: false,
        reason: 'locked',
        chapter: {
          id: chapter.id,
          chapter_number: chapter.chapter_number,
          title: chapter.title,
          is_free: chapter.is_free,
        },
        pages: [],
      })
    }

    const { data: pageRows } = await admin
      .from('work_pages')
      .select('page_number, storage_path')
      .eq('chapter_id', chapter.id)
      .order('page_number', { ascending: true })

    const signedPages: Array<{ pageNumber: number; imageSrc: string }> = []
    for (const row of pageRows ?? []) {
      const p = row.storage_path
      if (p.startsWith('/artworks/') || p.startsWith('https://')) {
        signedPages.push({ pageNumber: row.page_number, imageSrc: p })
      } else {
        const { data: signed } = await admin.storage.from('work-pages').createSignedUrl(p, 90)
        if (signed?.signedUrl) {
          signedPages.push({ pageNumber: row.page_number, imageSrc: signed.signedUrl })
        }
      }
    }

    return jsonResponse({
      allowed: true,
      chapter: {
        id: chapter.id,
        chapter_number: chapter.chapter_number,
        title: chapter.title,
        is_free: chapter.is_free,
      },
      pages: signedPages,
    })
  } catch (err) {
    console.error('get-chapter-pages error:', err)
    return jsonResponse({ error: 'Erreur interne lors du chargement des planches.' }, 500)
  }
})
