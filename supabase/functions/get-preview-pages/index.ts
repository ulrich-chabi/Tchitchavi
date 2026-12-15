import { withCors } from '../_shared/cors.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = { 'Cache-Control': 'no-store' }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

async function hashIdentity(secret: string, identity: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(identity))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

Deno.serve(withCors(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return reply({ error: 'Méthode non autorisée.' }, 405)

  const contentLength = Number(request.headers.get('Content-Length') ?? 0)
  if (contentLength > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return reply({ error: 'Service de lecture indisponible.' }, 503)

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  let userId: string | null = null
  const authorization = request.headers.get('Authorization')
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (bearer && !bearer.startsWith('sb_publishable_')) {
    const { data: userData, error: userError } = await admin.auth.getUser(bearer)
    if (!userError) userId = userData.user?.id ?? null
  }

  const rpmLimit = Number(Deno.env.get('PREVIEW_RPM_LIMIT') ?? 60)
  if (!Number.isInteger(rpmLimit) || rpmLimit < 1 || rpmLimit > 10000) {
    return reply({ error: 'Service de lecture indisponible.' }, 503)
  }
  const forwardedFor = request.headers.get('x-forwarded-for')
  const clientIp = request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-real-ip')
    ?? forwardedFor?.split(',').at(-1)?.trim()
    ?? 'unknown-client'
  const identity = userId ? 'user:' + userId : 'ip:' + clientIp
  const keyHash = await hashIdentity(serviceKey, identity)
  const { data: allowed, error: limitError } = await admin.rpc('consume_preview_rate_limit', {
    p_key_hash: keyHash,
    p_limit: rpmLimit,
    p_window_seconds: 60,
  })
  if (limitError) return reply({ error: 'Service de lecture indisponible.' }, 503)
  if (allowed !== true) {
    return new Response(JSON.stringify({ error: 'Trop de demandes. Réessayez dans une minute.' }), {
      status: 429,
      headers: { ...headers, 'Content-Type': 'application/json', 'Retry-After': '60' },
    })
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return reply({ error: 'Requête invalide.' }, 400)
  }
  if (new TextEncoder().encode(rawBody).length > 2048) return reply({ error: 'Requête trop volumineuse.' }, 413)

  let body: { work_id?: unknown; chapter_id?: unknown; device_id?: unknown; offline_download?: unknown }
  try {
    body = JSON.parse(rawBody)
  } catch {
    return reply({ error: 'Requête invalide.' }, 400)
  }
  if (typeof body.work_id !== 'string' || !uuidPattern.test(body.work_id)) {
    return reply({ error: 'Œuvre introuvable.' }, 404)
  }
  if (body.offline_download !== undefined && typeof body.offline_download !== 'boolean') return reply({ error: 'Requête invalide.' }, 400)
  if (body.offline_download === true && !userId) return reply({ error: 'Connectez-vous pour télécharger un chapitre.' }, 401)
  if (body.chapter_id !== undefined && (typeof body.chapter_id !== 'string' || !uuidPattern.test(body.chapter_id))) {
    return reply({ error: 'Chapitre invalide.' }, 400)
  }

  const { data: work, error: workError } = await admin
    .from('works')
    .select('id,status,pass_eligible')
    .eq('id', body.work_id)
    .maybeSingle()
  if (workError || !work) return reply({ error: 'Œuvre introuvable.' }, 404)

  let chapterQuery = admin
    .from('work_chapters')
    .select('id,chapter_number,title,is_free_preview')
    .eq('work_id', work.id)
    .eq('status', 'published')
    .order('chapter_number', { ascending: true })
    .limit(1)
  if (typeof body.chapter_id === 'string') chapterQuery = chapterQuery.eq('id', body.chapter_id).limit(1)
  const { data: chapters, error: chapterError } = await chapterQuery
  const chapter = chapters?.[0]
  if (chapterError || !chapter) return reply({ error: 'Aucun aperçu disponible.' }, 404)

  let hasPurchase = false
  let hasWorkPurchase = false
  let hasChapterPurchase = false
  let hasPass = false
  if (userId) {
    const [workPurchase, chapterPurchase] = await Promise.all([
      admin.from('purchases').select('id').eq('user_id', userId).eq('work_id', work.id).is('chapter_id', null).eq('status', 'paid').limit(1),
      admin.from('purchases').select('id').eq('user_id', userId).eq('chapter_id', chapter.id).eq('status', 'paid').limit(1),
    ])
    if (workPurchase.error || chapterPurchase.error) return reply({ error: 'Vérification des droits impossible.' }, 503)
    hasWorkPurchase = Boolean(workPurchase.data?.length)
    hasChapterPurchase = Boolean(chapterPurchase.data?.length)
    hasPurchase = hasWorkPurchase || hasChapterPurchase
    if (work.pass_eligible && work.status === 'published') {
      const { data: subscriptions, error: passError } = await admin.from('pass_subscriptions').select('id')
        .eq('user_id', userId).eq('status', 'active').eq('is_demo', false).gt('period_end', new Date().toISOString())
        .order('period_end', { ascending: false }).limit(1)
      if (passError) return reply({ error: 'Vérification du Pass impossible.' }, 503)
      hasPass = Boolean(subscriptions?.length)
    }
  }
  if (work.status !== 'published' && !hasPurchase) return reply({ error: 'Œuvre introuvable.' }, 404)

  const { data: pages, error: pagesError } = await admin
    .from('work_pages')
    .select('page_number,storage_path,is_preview')
    .eq('chapter_id', chapter.id)
    .order('page_number', { ascending: true })
  if (pagesError) return reply({ error: 'Lecture indisponible.' }, 503)

  const hasFullAccess = hasWorkPurchase || hasChapterPurchase || hasPass
  if (body.offline_download === true && !(hasWorkPurchase || hasChapterPurchase)) {
    return reply({ error: 'Le téléchargement hors ligne est réservé aux chapitres achetés.' }, 403)
  }
  const accessiblePages = (pages ?? []).filter((page) => page.is_preview || chapter.is_free_preview || hasFullAccess)
  if (!accessiblePages.length) return reply({ error: 'Aucun aperçu gratuit disponible.' }, 404)

  const signedUrlTtl = body.offline_download === true ? 600 : 90
  const signedPages = await Promise.all(accessiblePages.map(async (page) => {
    const { data, error } = await admin.storage.from('work-pages').createSignedUrl(page.storage_path, signedUrlTtl)
    if (error || !data?.signedUrl) return null
    return { page_number: page.page_number, signed_url: data.signedUrl }
  }))
  const result = signedPages.filter((page): page is { page_number: number; signed_url: string } => page !== null)
  if (!result.length) return reply({ error: 'Lecture indisponible.' }, 503)

  // Aggregate successful public preview starts without storing a reader identifier.
  if (!hasFullAccess && work.status === 'published') {
    try { await admin.rpc('record_creator_preview_start', { p_work_id: work.id }) }
    catch { /* Analytics must not interrupt a valid reading session. */ }
  }

  if (hasFullAccess && userId) {
    if (typeof body.device_id !== 'string' || !uuidPattern.test(body.device_id)) {
      return reply({ error: 'Identifiant de cet appareil indisponible. Réessayez après avoir actualisé la page.' }, 400)
    }
    const deviceHash = await hashIdentity(serviceKey, 'reader-device:' + userId + ':' + body.device_id)
    const { data: device, error: deviceError } = await admin.rpc('register_authorized_reader_device', {
      p_user_id: userId,
      p_device_fingerprint_hash: deviceHash,
      p_label: 'Navigateur web',
    })
    if (deviceError) return reply({ error: 'Vérification des appareils autorisés impossible.' }, 503)
    if (!device?.allowed) return reply({ error: 'Limite de trois appareils atteinte. Révoquez-en un depuis votre compte, puis réessayez.' }, 403)
  }

  return reply({ pages: result, expires_in: signedUrlTtl, access: hasPurchase ? 'purchased' : hasPass ? 'pass' : 'preview', watermark_id: hasFullAccess ? userId : null, chapter_id: chapter.id, chapter_number: chapter.chapter_number, chapter_title: chapter.title })
}))
