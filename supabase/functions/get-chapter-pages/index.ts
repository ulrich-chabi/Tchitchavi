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

function extractClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp.slice(0, 128)
  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp.slice(0, 128)
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded.slice(0, 128)
  return 'unknown'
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

    const body = (await req.json().catch(() => null)) as {
      work_id?: string
      chapter_id?: string
      chapter_number?: number
    } | null
    const workId = typeof body?.work_id === 'string' ? body.work_id.trim() : ''
    const requestedChapterId = typeof body?.chapter_id === 'string' ? body.chapter_id.trim() : ''
    const chapterNumber =
      typeof body?.chapter_number === 'number' &&
      Number.isInteger(body.chapter_number) &&
      body.chapter_number > 0 &&
      body.chapter_number <= 5000
        ? body.chapter_number
        : 1

    if (!UUID_PATTERN.test(workId)) {
      return jsonResponse({ error: 'Identifiant de série invalide.' }, 400)
    }
    if (requestedChapterId && !UUID_PATTERN.test(requestedChapterId)) {
      return jsonResponse({ error: 'Identifiant de chapitre invalide.' }, 400)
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

    // Double rate limit: Client IP (120/min) + authenticated User ID (90/min) — OWASP 2025 / P10
    const clientIp = extractClientIp(req)
    const ipRateKey = await sha256Hex(`chapter-pages:ip:${clientIp}`)
    const rateChecks: Array<PromiseLike<{ data: unknown }>> = [
      admin.schema('private').rpc('consume_edge_rate_limit', {
        p_key_hash: ipRateKey,
        p_limit: 120,
        p_window_seconds: 60,
      }),
    ]
    if (userId) {
      const userRateKey = await sha256Hex(`chapter-pages:user:${userId}`)
      rateChecks.push(
        admin.schema('private').rpc('consume_edge_rate_limit', {
          p_key_hash: userRateKey,
          p_limit: 90,
          p_window_seconds: 60,
        }),
      )
    }
    const rateResults = await Promise.all(rateChecks)
    if (rateResults.some((res) => res.data === false)) {
      return jsonResponse({ error: 'Trop de requêtes. Patientez quelques instants.' }, 429)
    }

    // Load work + creator owner
    const { data: work, error: workError } = await admin
      .from('works')
      .select('id, status, creator_id, creators!inner(profile_id)')
      .eq('id', workId)
      .maybeSingle()

    if (workError || !work) {
      return jsonResponse({ error: 'Œuvre introuvable.' }, 404)
    }

    const creatorProfileId = Array.isArray(work.creators)
      ? (work.creators[0] as { profile_id?: string | null } | undefined)?.profile_id
      : (work.creators as { profile_id?: string | null } | null)?.profile_id
    const isOwner = Boolean(userId && creatorProfileId && creatorProfileId === userId)

    // Preload paid purchases for this user on this work so buyers retain permanent reading access
    // even if a creator later withdraws the series or chapter from public sale.
    let userPurchases: Array<{ id: string; chapter_id: string | null }> = []
    if (userId) {
      const { data: purchases } = await admin
        .from('purchases')
        .select('id, chapter_id')
        .eq('user_id', userId)
        .eq('work_id', workId)
        .eq('status', 'paid')
      userPurchases = purchases ?? []
    }
    const hasPurchasedAnyInWork = userPurchases.length > 0

    if (work.status !== 'published' && !isOwner && !isAdmin && !hasPurchasedAnyInWork) {
      return jsonResponse({ error: 'Cette œuvre n’est pas encore publiée.' }, 403)
    }

    // Load chapters
    const { data: chapters } = await admin
      .from('work_chapters')
      .select('id, chapter_number, title, status, is_free, price_amount, price_currency, free_preview_pages')
      .eq('work_id', workId)
      .order('chapter_number', { ascending: true })

    const hasPurchasedChapter = (chapId: string) =>
      userPurchases.some((p) => p.chapter_id === chapId || p.chapter_id === null)

    const visibleChapters = (chapters ?? []).filter(
      (ch) =>
        isOwner ||
        isAdmin ||
        hasPurchasedChapter(ch.id) ||
        (work.status === 'published' && ch.status === 'published'),
    )
    const chapter =
      (requestedChapterId ? visibleChapters.find((ch) => ch.id === requestedChapterId) : null) ??
      visibleChapters.find((ch) => ch.chapter_number === chapterNumber) ??
      visibleChapters[0] ??
      null

    if (!chapter) {
      return jsonResponse({ allowed: true, preview_only: false, total_pages: 0, chapter: null, pages: [] })
    }

    // Server-side chapter-level entitlement check (P03 — Chariow chapter-by-chapter model)
    const isFreeChapter = Boolean(chapter.is_free) || (chapter.price_amount ?? 0) <= 0
    const hasAccess = isOwner || isAdmin || isFreeChapter || hasPurchasedChapter(chapter.id)

    const { data: pageRows } = await admin
      .from('work_pages')
      .select('page_number, storage_path')
      .eq('chapter_id', chapter.id)
      .order('page_number', { ascending: true })

    const allRows = pageRows ?? []
    const totalPages = allRows.length
    const freePreviewCount = Math.max(0, Math.min(5, chapter.free_preview_pages ?? 0))

    const chapterPayload = {
      id: chapter.id,
      chapter_number: chapter.chapter_number,
      title: chapter.title,
      is_free: isFreeChapter,
      price_amount: chapter.price_amount ?? 0,
      price_currency: chapter.price_currency ?? 'XOF',
      free_preview_pages: freePreviewCount,
    }

    if (!hasAccess && freePreviewCount <= 0) {
      return jsonResponse({
        allowed: false,
        preview_only: false,
        reason: 'locked',
        total_pages: totalPages,
        chapter: chapterPayload,
        pages: [],
      })
    }

    const rowsToSign = hasAccess ? allRows : allRows.slice(0, freePreviewCount)
    const signedPages: Array<{ pageNumber: number; imageSrc: string }> = []
    for (const row of rowsToSign) {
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
      allowed: hasAccess,
      preview_only: !hasAccess && signedPages.length > 0,
      reason: hasAccess ? undefined : 'preview_limit',
      total_pages: totalPages,
      chapter: chapterPayload,
      pages: signedPages,
    })
  } catch (err) {
    console.error('get-chapter-pages error:', err)
    return jsonResponse({ error: 'Erreur interne lors du chargement des planches.' }, 500)
  }
})
