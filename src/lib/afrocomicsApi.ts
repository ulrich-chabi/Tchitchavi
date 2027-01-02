import { DEFAULT_COVER_SRC, type Creator, type Work } from '../data/catalogTypes'
import { amountToXof, type Currency } from '../data/i18n'
import type {
  PriceRevision,
  PromoCodeRecord,
  StudioChapter,
  StudioPlate,
  StudioProject,
  StudioWorkStatus,
} from '../data/studioTypes'
import { isValidMetaPixelId, isValidTikTokPixelId, normalizeMetaPixelId, normalizeTikTokPixelId } from './creatorPixels'
import { slugify } from './routing'
import { getSupabaseEnv, supabase } from './supabaseClient'

export type UserRole = 'reader' | 'creator' | 'admin'

export type UserProfile = {
  id: string
  email: string
  role: UserRole
  displayName: string
  preferredCurrency: Currency
  creatorId: string | null
  creatorDisplayName: string | null
  metaPixelId: string
  tiktokPixelId: string
}

export type PurchasedChapterRecord = {
  id: string
  workId: string
  chapterId: string | null
  purchaseKind?: 'chapter' | 'bundle'
  amountMinor: number
  currency: Currency
  paidAt: string
  workTitle?: string
  workSlug?: string
  workCoverUrl?: string
  workCreator?: string
  chapterNumber?: number
  chapterTitle?: string
}

export type PromoPreviewResult = {
  valid: boolean
  code?: string
  discountLabel?: string
  originalAmount?: number
  discountAmount?: number
  finalAmount?: number
  currency?: Currency
  error: string | null
}

export type AdminReviewItem = {
  id: string
  slug: string
  title: string
  creatorName: string
  genre: string
  coverUrl: string
  summary: string
  status: StudioWorkStatus
  firstApprovedAt: string | null
  reviewNote: string
  chapterCount: number
  pageCount: number
  updatedAt: string
  chapters: Array<{
    id: string
    chapterNumber: number
    title: string
    summary: string
    status: 'draft' | 'published'
    isFree: boolean
    priceAmount: number
    priceCurrency: Currency
    freePreviewPages: number
    plateCount: number
  }>
}

type DbChapterRow = {
  id: string
  chapter_number: number
  title: string
  summary?: string | null
  status: 'draft' | 'published'
  is_free: boolean
  price_amount?: number | null
  price_currency?: Currency | null
  free_preview_pages?: number | null
  author_note: string
  plate_count: number
  updated_at: string
}

type DbWorkRow = {
  id: string
  slug: string
  creator_id: string
  title: string
  creator_name: string
  genre: string
  summary: string
  cover_url: string
  accent_hex: string
  pricing_model: 'free' | 'purchase'
  price_cents: number
  bundle_enabled?: boolean | null
  bundle_price_amount?: number | null
  bundle_price_currency?: Currency | null
  status: StudioWorkStatus
  first_approved_at: string | null
  review_note: string
  chapter_count: number
  page_count: number
  popularity_rank: number
  is_featured: boolean
  updated_at: string
  work_chapters?: DbChapterRow[]
}

function mapDbWorkToPublicWork(row: DbWorkRow, creatorPixelsById: Map<string, { metaPixelId: string; tiktokPixelId: string }>): Work {
  const publishedChapters = (row.work_chapters ?? [])
    .filter((ch) => ch.status === 'published' && (ch.plate_count ?? 0) > 0)
    .sort((a, b) => a.chapter_number - b.chapter_number)

  const mappedChapters = publishedChapters.map((ch) => {
    const amount = Math.max(0, Math.round(ch.price_amount ?? 0))
    const currency = (ch.price_currency ?? 'XOF') as Currency
    const isFree = Boolean(ch.is_free) || amount <= 0
    return {
      id: ch.id,
      chapterNumber: ch.chapter_number,
      title: ch.title,
      summary: ch.summary ?? '',
      isFree,
      priceAmount: isFree ? 0 : amount,
      priceCurrency: currency,
      freePreviewPages: isFree ? 0 : Math.max(0, Math.min(5, ch.free_preview_pages ?? 0)),
      plateCount: ch.plate_count ?? 0,
      plates: [] as string[],
    }
  })

  const paidChapters = mappedChapters.filter((c) => !c.isFree && c.priceAmount > 0)
  const sortedPaid = [...paidChapters].sort(
    (a, b) => amountToXof(a.priceAmount, a.priceCurrency) - amountToXof(b.priceAmount, b.priceCurrency),
  )
  const lowestPaid = sortedPaid[0]
  const highestPaid = sortedPaid[sortedPaid.length - 1]
  const minPriceXof = lowestPaid ? amountToXof(lowestPaid.priceAmount, lowestPaid.priceCurrency) : 0
  const maxPriceXof = highestPaid ? amountToXof(highestPaid.priceAmount, highestPaid.priceCurrency) : 0

  const chaptersCount = Math.max(mappedChapters.length, 1)
  const publishedPagesCount = mappedChapters.reduce((sum, ch) => sum + (ch.plateCount || 0), 0)

  const bundleAmount = Math.max(0, Math.round(row.bundle_price_amount ?? 0))
  const bundleEnabled = Boolean(row.bundle_enabled) && bundleAmount > 0 && paidChapters.length >= 2
  const pixels = creatorPixelsById.get(row.creator_id)

  return {
    id: row.id,
    slug: row.slug,
    creatorId: row.creator_id,
    title: row.title,
    creator: row.creator_name,
    country: '',
    genre: row.genre,
    format: 'Série',
    language: 'Français',
    price: minPriceXof,
    startingPriceAmount: lowestPaid?.priceAmount ?? 0,
    startingPriceCurrency: lowestPaid?.priceCurrency ?? 'XOF',
    hasMultiplePrices:
      paidChapters.length > 0 && (minPriceXof !== maxPriceXof || paidChapters.length < mappedChapters.length),
    pricingModel: paidChapters.length > 0 ? 'purchase' : 'free',
    chapters: chaptersCount,
    pages: publishedPagesCount > 0 ? publishedPagesCount : Math.max(row.page_count, 1),
    description: row.summary || 'Série illustrée publiée sur Afrocomics.',
    longDescription: row.summary || 'Série illustrée publiée sur Afrocomics.',
    art: 'coral',
    mark: '✦',
    coverImage: row.cover_url || DEFAULT_COVER_SRC,
    accentHex: row.accent_hex || '#CC361B',
    status: 'ongoing',
    popularityRank: row.popularity_rank,
    featured: row.is_featured,
    reader_effect: 'fade',
    bundleEnabled,
    bundlePriceAmount: bundleEnabled ? bundleAmount : 0,
    bundlePriceCurrency: (row.bundle_price_currency ?? 'XOF') as Currency,
    metaPixelId: pixels?.metaPixelId || undefined,
    tiktokPixelId: pixels?.tiktokPixelId || undefined,
    customChapters: mappedChapters,
  }
}

async function invokeEdgeFunction<T>(
  name: string,
  body: Record<string, unknown>,
  requireAuth = false,
): Promise<{ data: T | null; error: string | null; code?: string }> {
  if (!supabase) return { data: null, error: 'Service momentanément indisponible.' }
  const { url, publishableKey } = getSupabaseEnv()
  const { data: sessionData } = await supabase.auth.getSession()
  const accessToken = sessionData.session?.access_token ?? null

  if (requireAuth && !accessToken) {
    return { data: null, error: 'Veuillez vous connecter pour effectuer cette action.' }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: publishableKey,
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  try {
    const response = await fetch(`${url}/functions/v1/${name}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })

    const payload = (await response.json().catch(() => null)) as (T & { error?: string; code?: string }) | null
    if (!response.ok) {
      return {
        data: null,
        error: payload?.error ?? `Erreur serveur (${response.status}).`,
        code: payload?.code,
      }
    }
    return { data: payload as T, error: null }
  } catch {
    return {
      data: null,
      error: 'Connexion au serveur impossible. Vérifiez votre réseau et réessayez.',
    }
  }
}

// ============================================================================
// 1. PUBLIC CATALOGUE & CREATORS
// ============================================================================
export async function fetchPublicCatalog(): Promise<{ works: Work[]; creators: Creator[] }> {
  if (!supabase) return { works: [], creators: [] }

  const [{ data: creatorRows, error: cErr }, { data: workRows, error: wErr }] = await Promise.all([
    supabase
      .from('creators')
      .select('id, display_name, bio, city, country, avatar_url, accent_hex, meta_pixel_id, tiktok_pixel_id')
      .eq('status', 'published')
      .order('display_name', { ascending: true }),
    supabase
      .from('works')
      .select(
        `
        id, slug, creator_id, title, creator_name, genre, summary, cover_url, accent_hex,
        pricing_model, price_cents, bundle_enabled, bundle_price_amount, bundle_price_currency,
        status, first_approved_at, review_note,
        chapter_count, page_count, popularity_rank, is_featured, updated_at,
        work_chapters (id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, author_note, plate_count, updated_at)
      `,
      )
      .eq('status', 'published')
      .order('popularity_rank', { ascending: true })
      .order('created_at', { ascending: false }),
  ])

  if (cErr) throw cErr
  if (wErr) throw wErr

  const creatorPixelsById = new Map<string, { metaPixelId: string; tiktokPixelId: string }>()
  const creators: Creator[] = (creatorRows ?? []).map((c) => {
    const metaPixelId = (c.meta_pixel_id ?? '').trim()
    const tiktokPixelId = (c.tiktok_pixel_id ?? '').trim()
    if (metaPixelId || tiktokPixelId) {
      creatorPixelsById.set(c.id, { metaPixelId, tiktokPixelId })
    }
    return {
      id: c.id,
      name: c.display_name,
      bio: c.bio,
      city: c.city,
      country: c.country,
      avatarArt: c.avatar_url || DEFAULT_COVER_SRC,
      accentHex: c.accent_hex || '#CC361B',
      metaPixelId: metaPixelId || undefined,
      tiktokPixelId: tiktokPixelId || undefined,
    }
  })

  const works: Work[] = ((workRows ?? []) as unknown as DbWorkRow[])
    .map((row) => mapDbWorkToPublicWork(row, creatorPixelsById))
    .filter((w) => (w.customChapters?.length ?? 0) > 0)

  return { works, creators }
}

// ============================================================================
// 2. AUTH & PROFILE
// ============================================================================
export async function fetchUserProfile(userId: string, email: string): Promise<UserProfile> {
  if (!supabase) {
    return {
      id: userId,
      email,
      role: 'reader',
      displayName: email.split('@')[0] || 'Lecteur',
      preferredCurrency: 'XOF',
      creatorId: null,
      creatorDisplayName: null,
      metaPixelId: '',
      tiktokPixelId: '',
    }
  }

  const [{ data: profile }, { data: creator }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, role, display_name, preferred_currency')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('creators')
      .select('id, display_name, meta_pixel_id, tiktok_pixel_id')
      .eq('profile_id', userId)
      .maybeSingle(),
  ])

  return {
    id: userId,
    email,
    role: (profile?.role as UserRole) ?? 'reader',
    displayName: profile?.display_name || email.split('@')[0] || 'Lecteur',
    preferredCurrency: (profile?.preferred_currency as Currency) ?? 'XOF',
    creatorId: creator?.id ?? null,
    creatorDisplayName: creator?.display_name ?? null,
    metaPixelId: creator?.meta_pixel_id ?? '',
    tiktokPixelId: creator?.tiktok_pixel_id ?? '',
  }
}

export async function updateUserProfile(
  userId: string,
  patch: { displayName?: string; preferredCurrency?: Currency },
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }
  const dbPatch: Record<string, unknown> = {}
  if (patch.displayName !== undefined) dbPatch.display_name = patch.displayName.trim()
  if (patch.preferredCurrency !== undefined) dbPatch.preferred_currency = patch.preferredCurrency
  const { error } = await supabase.from('profiles').update(dbPatch).eq('id', userId)
  return { error: error ? error.message : null }
}

export async function updateCreatorPixelsRemote(
  userId: string,
  displayName: string,
  input: { metaPixelId: string; tiktokPixelId: string },
): Promise<{ creatorId?: string; metaPixelId?: string; tiktokPixelId?: string; error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }
  const metaPixelId = normalizeMetaPixelId(input.metaPixelId)
  const tiktokPixelId = normalizeTikTokPixelId(input.tiktokPixelId)
  if (!isValidMetaPixelId(metaPixelId)) {
    return { error: 'ID Meta Pixel invalide : saisissez entre 10 et 20 chiffres (ou laissez vide).' }
  }
  if (!isValidTikTokPixelId(tiktokPixelId)) {
    return { error: 'ID TikTok Pixel invalide : saisissez 10 à 30 caractères alphanumériques (ou laissez vide).' }
  }

  const creator = await ensureCreatorRecord(userId, displayName)
  const { error } = await supabase
    .from('creators')
    .update({
      meta_pixel_id: metaPixelId,
      tiktok_pixel_id: tiktokPixelId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', creator.creatorId)

  if (error) return { error: error.message }
  return { creatorId: creator.creatorId, metaPixelId, tiktokPixelId, error: null }
}

// ============================================================================
// 3. USER LIBRARY (Favorites, Follows, Reading Progress, Purchased Chapters)
// ============================================================================
export type RemoteLibraryData = {
  favoriteIds: string[]
  unlockedIds: string[]
  bundleUnlockedWorkIds: string[]
  unlockedChapterIds: string[]
  purchasedChapters: PurchasedChapterRecord[]
  followedCreators: string[]
  progressByWork: Record<string, { chapter: number; page: number; totalPages: number; updatedAt: number }>
}

export async function fetchUserLibraryData(userId: string): Promise<RemoteLibraryData | null> {
  if (!supabase) return null

  const [favRes, progRes, followRes, buyRes] = await Promise.all([
    supabase.from('favorites').select('work_id').eq('user_id', userId),
    supabase.from('reading_progress').select('work_id, chapter_number, page_number, total_pages, updated_at').eq('user_id', userId),
    supabase
      .from('creator_follows')
      .select('creator_id, creators (display_name)')
      .eq('user_id', userId),
    supabase
      .from('purchases')
      .select(
        'id, work_id, chapter_id, purchase_kind, amount_cents, currency, status, paid_at, works (title, slug, cover_url, creator_name), work_chapters (chapter_number, title)',
      )
      .eq('user_id', userId)
      .eq('status', 'paid')
      .order('paid_at', { ascending: false }),
  ])

  const favoriteIds = (favRes.data ?? []).map((r) => r.work_id)
  const purchasedChapters: PurchasedChapterRecord[] = (buyRes.data ?? []).map((r) => {
    const workJoin = (Array.isArray(r.works) ? r.works[0] : r.works) as
      | { title?: string; slug?: string; cover_url?: string; creator_name?: string }
      | null
      | undefined
    const chapterJoin = (Array.isArray(r.work_chapters) ? r.work_chapters[0] : r.work_chapters) as
      | { chapter_number?: number; title?: string }
      | null
      | undefined
    return {
      id: r.id,
      workId: r.work_id,
      chapterId: r.chapter_id ?? null,
      purchaseKind: (r.purchase_kind as 'chapter' | 'bundle' | undefined) ?? (r.chapter_id ? 'chapter' : 'bundle'),
      amountMinor: r.amount_cents,
      currency: (r.currency as Currency) ?? 'XOF',
      paidAt: r.paid_at,
      workTitle: workJoin?.title,
      workSlug: workJoin?.slug,
      workCoverUrl: workJoin?.cover_url,
      workCreator: workJoin?.creator_name,
      chapterNumber: chapterJoin?.chapter_number,
      chapterTitle: chapterJoin?.title,
    }
  })

  const unlockedSet = new Set<string>()
  const bundleUnlockedSet = new Set<string>()
  const unlockedChapterSet = new Set<string>()
  for (const p of purchasedChapters) {
    unlockedSet.add(p.workId)
    if (p.chapterId === null || p.purchaseKind === 'bundle') {
      bundleUnlockedSet.add(p.workId)
    } else {
      unlockedChapterSet.add(p.chapterId)
    }
  }

  const followedCreators: string[] = []
  for (const row of followRes.data ?? []) {
    const rec = row.creators as { display_name?: string } | Array<{ display_name?: string }> | null
    const name = Array.isArray(rec) ? rec[0]?.display_name : rec?.display_name
    if (name) followedCreators.push(name)
  }

  const progressByWork: RemoteLibraryData['progressByWork'] = {}
  for (const p of progRes.data ?? []) {
    progressByWork[p.work_id] = {
      chapter: p.chapter_number,
      page: p.page_number,
      totalPages: p.total_pages,
      updatedAt: new Date(p.updated_at).getTime(),
    }
  }

  return {
    favoriteIds,
    unlockedIds: [...unlockedSet],
    bundleUnlockedWorkIds: [...bundleUnlockedSet],
    unlockedChapterIds: [...unlockedChapterSet],
    purchasedChapters,
    followedCreators,
    progressByWork,
  }
}

export async function setFavoriteRemote(userId: string, workId: string, shouldAdd: boolean) {
  if (!supabase) return
  if (shouldAdd) {
    await supabase.from('favorites').upsert({ user_id: userId, work_id: workId }, { onConflict: 'user_id,work_id' })
  } else {
    await supabase.from('favorites').delete().eq('user_id', userId).eq('work_id', workId)
  }
}

export async function setCreatorFollowRemote(userId: string, creatorId: string, shouldFollow: boolean) {
  if (!supabase) return
  if (shouldFollow) {
    await supabase
      .from('creator_follows')
      .upsert({ user_id: userId, creator_id: creatorId }, { onConflict: 'user_id,creator_id' })
  } else {
    await supabase.from('creator_follows').delete().eq('user_id', userId).eq('creator_id', creatorId)
  }
}

export async function saveProgressRemote(
  userId: string,
  workId: string,
  chapter: number,
  page: number,
  totalPages: number,
) {
  if (!supabase) return
  await supabase.from('reading_progress').upsert(
    {
      user_id: userId,
      work_id: workId,
      chapter_number: Math.max(1, chapter),
      page_number: Math.max(1, page),
      total_pages: Math.max(1, totalPages),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,work_id' },
  )
}

// ============================================================================
// 4. SECURE READER PAGES (Signed URLs 90s via Edge Function)
// ============================================================================
export type SecureChapterPagesResult = {
  allowed: boolean
  previewOnly: boolean
  totalPages: number
  chapter: {
    id: string
    chapter_number: number
    title: string
    is_free: boolean
    price_amount: number
    price_currency: Currency
    free_preview_pages: number
  } | null
  pages: Array<{ pageNumber: number; imageSrc: string }>
  error: string | null
}

export async function fetchSecureChapterPages(
  workId: string,
  chapterNumber: number,
  chapterId?: string,
): Promise<SecureChapterPagesResult> {
  const { data, error } = await invokeEdgeFunction<{
    allowed: boolean
    preview_only?: boolean
    total_pages?: number
    chapter: SecureChapterPagesResult['chapter']
    pages: Array<{ pageNumber: number; imageSrc: string }>
  }>(
    'get-chapter-pages',
    {
      work_id: workId,
      chapter_number: chapterNumber,
      ...(chapterId ? { chapter_id: chapterId } : {}),
    },
    false,
  )

  if (error || !data) {
    return {
      allowed: false,
      previewOnly: false,
      totalPages: 0,
      chapter: null,
      pages: [],
      error: error ?? 'Impossible de charger les planches.',
    }
  }

  return {
    allowed: Boolean(data.allowed),
    previewOnly: Boolean(data.preview_only),
    totalPages: data.total_pages ?? data.pages.length,
    chapter: data.chapter,
    pages: data.pages ?? [],
    error: null,
  }
}

// ============================================================================
// 5. LIVE CHECKOUT (CHAPTER OR SERIES BUNDLE + PROMO CODES — ZERO SANDBOX)
// ============================================================================
export async function previewCheckoutPromo(params: {
  purchaseKind: 'chapter' | 'bundle'
  workId: string
  chapterId?: string
  currency: Currency
  promoCode: string
}): Promise<PromoPreviewResult> {
  const { data, error } = await invokeEdgeFunction<{
    ok: boolean
    valid?: boolean
    code?: string
    discount_label?: string
    original_amount?: number
    discount_amount?: number
    final_amount?: number
    currency?: Currency
    error?: string
  }>(
    'create-chapter-checkout',
    {
      action: 'preview_promo',
      purchase_kind: params.purchaseKind,
      work_id: params.workId,
      ...(params.chapterId ? { chapter_id: params.chapterId } : {}),
      currency: params.currency,
      promo_code: params.promoCode.trim().toUpperCase(),
    },
    false,
  )

  if (error || !data) {
    return { valid: false, error: error ?? 'Impossible de vérifier ce code promo.' }
  }
  if (!data.valid) {
    return { valid: false, error: data.error ?? 'Code promo invalide ou expiré.' }
  }
  return {
    valid: true,
    code: data.code,
    discountLabel: data.discount_label,
    originalAmount: data.original_amount,
    discountAmount: data.discount_amount,
    finalAmount: data.final_amount,
    currency: data.currency,
    error: null,
  }
}

export async function initiateChapterCheckout(params: {
  purchaseKind?: 'chapter' | 'bundle'
  workId: string
  chapterId?: string
  currency: Currency
  paymentMethod: 'card' | 'paypal' | 'apple' | 'google'
  promoCode?: string
  waiveWithdrawal: boolean
  returnUrl: string
}): Promise<{
  ok: boolean
  mode?: 'free' | 'redirect' | 'chapter_purchase'
  checkoutUrl?: string
  alreadyUnlocked?: boolean
  error: string | null
  code?: string
}> {
  const purchaseKind = params.purchaseKind ?? 'chapter'
  const { data, error, code } = await invokeEdgeFunction<{
    ok: boolean
    mode?: 'free' | 'redirect' | 'chapter_purchase'
    checkout_url?: string
    already_unlocked?: boolean
  }>(
    'create-chapter-checkout',
    {
      action: 'checkout',
      purchase_kind: purchaseKind,
      work_id: params.workId,
      ...(purchaseKind === 'chapter' && params.chapterId ? { chapter_id: params.chapterId } : {}),
      currency: params.currency,
      payment_method: params.paymentMethod,
      ...(params.promoCode?.trim() ? { promo_code: params.promoCode.trim().toUpperCase() } : {}),
      waive_withdrawal: params.waiveWithdrawal,
      return_url: params.returnUrl,
    },
    true,
  )

  if (error || !data?.ok) {
    return { ok: false, error: error ?? 'Impossible d’initialiser le paiement.', code }
  }
  return {
    ok: true,
    mode: data.mode,
    checkoutUrl: data.checkout_url,
    alreadyUnlocked: data.already_unlocked,
    error: null,
  }
}

// ============================================================================
// 6. CREATOR STUDIO (Postgres + Private Storage work-pages + Covers)
// ============================================================================
function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/data:([^;]+)/)?.[1] ?? 'image/jpeg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export async function ensureCreatorRecord(
  userId: string,
  displayName: string,
): Promise<{ creatorId: string; displayName: string }> {
  if (!supabase) throw new Error('Service indisponible.')
  const { data: existing } = await supabase
    .from('creators')
    .select('id, display_name')
    .eq('profile_id', userId)
    .maybeSingle()

  if (existing) return { creatorId: existing.id, displayName: existing.display_name }

  const cleanName = displayName.trim() || 'Créateur Afrocomics'
  const uniqueSlug = `${slugify(cleanName)}-${userId.slice(0, 6)}`
  const { data: created, error } = await supabase
    .from('creators')
    .insert({
      profile_id: userId,
      slug: uniqueSlug,
      display_name: cleanName,
      bio: 'Auteur indépendant publiant sur Afrocomics.',
      status: 'draft',
    })
    .select('id, display_name')
    .single()

  if (error || !created) {
    throw new Error(error?.message ?? 'Impossible de créer le profil créateur.')
  }
  return { creatorId: created.id, displayName: created.display_name }
}

export async function uploadCoverToStorage(userId: string, workId: string, dataUrl: string): Promise<string> {
  if (!supabase) return dataUrl
  const blob = dataUrlToBlob(dataUrl)
  const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg'
  const path = `${userId}/${workId}/cover-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('work-covers').upload(path, blob, {
    contentType: blob.type,
    upsert: true,
  })
  if (error) throw new Error(`Échec upload couverture : ${error.message}`)
  const { data } = supabase.storage.from('work-covers').getPublicUrl(path)
  return data.publicUrl
}

export async function fetchMyStudioProjects(userId: string): Promise<StudioProject[]> {
  if (!supabase) return []

  const { data: creator } = await supabase
    .from('creators')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  if (!creator) return []

  const { data: works, error } = await supabase
    .from('works')
    .select(
      `
      id, slug, creator_id, title, creator_name, genre, summary, cover_url, accent_hex,
      bundle_enabled, bundle_price_amount, bundle_price_currency,
      status, first_approved_at, review_note, chapter_count, page_count, updated_at,
      work_chapters (id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, author_note, plate_count, updated_at),
      price_revisions (id, chapter_id, previous_price_cents, previous_currency, next_price_cents, next_currency, reason, created_at)
    `,
    )
    .eq('creator_id', creator.id)
    .order('updated_at', { ascending: false })

  if (error || !works) return []

  const workIds = works.map((w) => w.id)
  const { data: allPageRows } =
    workIds.length > 0
      ? await supabase
          .from('work_pages')
          .select('id, chapter_id, work_id, page_number, storage_path, file_name, origin, from_double_spread, maybe_blank')
          .in('work_id', workIds)
          .order('page_number', { ascending: true })
      : { data: [] }

  const privatePaths = (allPageRows ?? [])
    .map((p) => p.storage_path)
    .filter((p) => !p.startsWith('/') && !p.startsWith('https://'))
  const signedMap = new Map<string, string>()
  if (privatePaths.length > 0) {
    const { data: signedUrls } = await supabase.storage.from('work-pages').createSignedUrls(privatePaths, 3600)
    for (const entry of signedUrls ?? []) {
      if (entry.path && entry.signedUrl) signedMap.set(entry.path, entry.signedUrl)
    }
  }

  return works.map((w) => {
    const chapters: StudioChapter[] = ((w.work_chapters ?? []) as DbChapterRow[])
      .sort((a, b) => a.chapter_number - b.chapter_number)
      .map((ch) => {
        const chPages = (allPageRows ?? [])
          .filter((p) => p.chapter_id === ch.id)
          .sort((a, b) => a.page_number - b.page_number)
          .map(
            (p): StudioPlate => ({
              id: p.id,
              storagePath: p.storage_path,
              src:
                p.storage_path.startsWith('/') || p.storage_path.startsWith('https://')
                  ? p.storage_path
                  : signedMap.get(p.storage_path) ?? DEFAULT_COVER_SRC,
              name: p.file_name || `planche-${p.page_number}.jpg`,
              origin: p.origin === 'pdf' ? 'pdf' : 'upload',
              fromDoubleSpread: p.from_double_spread,
              maybeBlank: p.maybe_blank,
            }),
          )
        const amount = Math.max(0, Math.round(ch.price_amount ?? 0))
        const isFree = Boolean(ch.is_free) || amount <= 0
        return {
          id: ch.id,
          chapterNumber: ch.chapter_number,
          title: ch.title,
          summary: ch.summary ?? '',
          status: ch.status,
          isFree,
          priceAmount: isFree ? 0 : amount,
          priceCurrency: (ch.price_currency ?? 'XOF') as Currency,
          freePreviewPages: isFree ? 0 : Math.max(0, Math.min(5, ch.free_preview_pages ?? 0)),
          authorNote: ch.author_note,
          plates: chPages,
          updatedAt: new Date(ch.updated_at).getTime(),
        }
      })

    const revisions: PriceRevision[] = (
      (w.price_revisions ?? []) as Array<{
        id: string
        chapter_id: string | null
        previous_price_cents: number
        previous_currency: Currency | null
        next_price_cents: number
        next_currency: Currency | null
        reason: string
        created_at: string
      }>
    )
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        id: r.id,
        chapterId: r.chapter_id,
        changedAt: new Date(r.created_at).getTime(),
        previousAmount: r.previous_price_cents,
        previousCurrency: (r.previous_currency ?? 'XOF') as Currency,
        nextAmount: r.next_price_cents,
        nextCurrency: (r.next_currency ?? 'XOF') as Currency,
        reason: r.reason,
      }))

    return {
      id: w.id,
      slug: w.slug,
      creatorId: w.creator_id,
      title: w.title,
      creator: w.creator_name,
      genre: w.genre,
      priceHistory: revisions,
      summary: w.summary,
      coverImage: w.cover_url || DEFAULT_COVER_SRC,
      accentHex: w.accent_hex || '#CC361B',
      status: w.status as StudioWorkStatus,
      firstApprovedAt: w.first_approved_at,
      reviewNote: w.review_note,
      bundleEnabled: Boolean(w.bundle_enabled),
      bundlePriceAmount: Math.max(0, Math.round(w.bundle_price_amount ?? 0)),
      bundlePriceCurrency: (w.bundle_price_currency ?? 'XOF') as Currency,
      chapters,
      updatedAt: new Date(w.updated_at).getTime(),
    }
  })
}

export async function createRemoteStudioProject(
  userId: string,
  displayName: string,
): Promise<StudioProject> {
  if (!supabase) throw new Error('Service indisponible.')
  const creator = await ensureCreatorRecord(userId, displayName)
  const uniqueSlug = `${slugify('nouvelle-serie')}-${Date.now().toString(36)}`

  const { data: work, error: wErr } = await supabase
    .from('works')
    .insert({
      slug: uniqueSlug,
      creator_id: creator.creatorId,
      title: 'Nouvelle série',
      creator_name: creator.displayName,
      genre: 'Action',
      summary: '',
      cover_url: DEFAULT_COVER_SRC,
      accent_hex: '#CC361B',
      pricing_model: 'purchase',
      price_cents: 0,
      status: 'draft',
    })
    .select('id, slug, updated_at')
    .single()

  if (wErr || !work) throw new Error(wErr?.message ?? 'Échec de création de la série.')

  const { data: ch, error: chErr } = await supabase
    .from('work_chapters')
    .insert({
      work_id: work.id,
      chapter_number: 1,
      title: 'Chapitre 1 : Ouverture',
      summary: '',
      status: 'draft',
      is_free: true,
      price_amount: 0,
      price_currency: 'XOF',
      free_preview_pages: 0,
      author_note: '',
    })
    .select('id, updated_at')
    .single()

  if (chErr || !ch) throw new Error(chErr?.message ?? 'Échec de création du chapitre initial.')

  return {
    id: work.id,
    slug: work.slug,
    creatorId: creator.creatorId,
    title: 'Nouvelle série',
    creator: creator.displayName,
    genre: 'Action',
    priceHistory: [],
    summary: '',
    coverImage: DEFAULT_COVER_SRC,
    accentHex: '#CC361B',
    status: 'draft',
    firstApprovedAt: null,
    reviewNote: '',
    updatedAt: new Date(work.updated_at).getTime(),
    chapters: [
      {
        id: ch.id,
        chapterNumber: 1,
        title: 'Chapitre 1 : Ouverture',
        summary: '',
        status: 'draft',
        isFree: true,
        priceAmount: 0,
        priceCurrency: 'XOF',
        freePreviewPages: 0,
        authorNote: '',
        plates: [],
        updatedAt: new Date(ch.updated_at).getTime(),
      },
    ],
  }
}

export async function updateRemoteStudioProject(
  projectId: string,
  patch: Partial<StudioProject>,
  options?: { canUpdateSlug?: boolean },
): Promise<{ status?: StudioWorkStatus; slug?: string; error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }

  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) {
    dbPatch.title = patch.title
    const cleanSlugBase = slugify(patch.title)
    if (options?.canUpdateSlug && cleanSlugBase && cleanSlugBase !== 'nouvelle-serie' && cleanSlugBase !== 'oeuvre') {
      dbPatch.slug = `${cleanSlugBase}-${projectId.slice(0, 6)}`
    }
  }
  if (patch.creator !== undefined) dbPatch.creator_name = patch.creator
  if (patch.genre !== undefined) dbPatch.genre = patch.genre
  if (patch.summary !== undefined) dbPatch.summary = patch.summary
  if (patch.coverImage !== undefined) dbPatch.cover_url = patch.coverImage
  if (patch.accentHex !== undefined) dbPatch.accent_hex = patch.accentHex
  if (patch.status !== undefined) dbPatch.status = patch.status
  if (patch.bundleEnabled !== undefined) dbPatch.bundle_enabled = patch.bundleEnabled
  if (patch.bundlePriceAmount !== undefined) dbPatch.bundle_price_amount = Math.max(0, Math.round(patch.bundlePriceAmount))
  if (patch.bundlePriceCurrency !== undefined) dbPatch.bundle_price_currency = patch.bundlePriceCurrency

  if (Object.keys(dbPatch).length === 0) return { error: null }

  const { data, error } = await supabase
    .from('works')
    .update(dbPatch)
    .eq('id', projectId)
    .select('status, slug')
    .single()

  if (error) return { error: error.message }
  return { status: data?.status as StudioWorkStatus | undefined, slug: data?.slug, error: null }
}

export async function deleteRemoteStudioProject(projectId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: null }
  const { error } = await supabase.from('works').delete().eq('id', projectId)
  if (!error) return { error: null }
  if (error.code === '23503' || error.message.toLowerCase().includes('foreign key')) {
    return {
      error:
        'Impossible de supprimer cette série car des lecteurs ont déjà acheté un ou plusieurs chapitres. Vous pouvez la repasser en brouillon privé.',
    }
  }
  return { error: error.message }
}

export async function addRemoteChapter(projectId: string, chapterNumber: number): Promise<StudioChapter> {
  if (!supabase) throw new Error('Service indisponible.')
  const { data, error } = await supabase
    .from('work_chapters')
    .insert({
      work_id: projectId,
      chapter_number: chapterNumber,
      title: `Chapitre ${chapterNumber}`,
      summary: '',
      status: 'draft',
      is_free: false,
      price_amount: 1500,
      price_currency: 'XOF',
      free_preview_pages: chapterNumber === 1 ? 2 : 0,
      author_note: '',
    })
    .select('id, updated_at')
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Impossible d’ajouter un chapitre.')
  return {
    id: data.id,
    chapterNumber,
    title: `Chapitre ${chapterNumber}`,
    summary: '',
    status: 'draft',
    isFree: false,
    priceAmount: 1500,
    priceCurrency: 'XOF',
    freePreviewPages: chapterNumber === 1 ? 2 : 0,
    authorNote: '',
    plates: [],
    updatedAt: new Date(data.updated_at).getTime(),
  }
}

export async function updateRemoteChapter(
  chapterId: string,
  patch: Partial<StudioChapter>,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }
  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) dbPatch.title = patch.title
  if (patch.summary !== undefined) dbPatch.summary = patch.summary
  if (patch.status !== undefined) dbPatch.status = patch.status
  if (patch.isFree !== undefined) dbPatch.is_free = patch.isFree
  if (patch.priceAmount !== undefined) dbPatch.price_amount = Math.max(0, Math.round(patch.priceAmount))
  if (patch.priceCurrency !== undefined) dbPatch.price_currency = patch.priceCurrency
  if (patch.freePreviewPages !== undefined) {
    dbPatch.free_preview_pages = Math.max(0, Math.min(5, Math.round(patch.freePreviewPages)))
  }
  if (patch.authorNote !== undefined) dbPatch.author_note = patch.authorNote
  if (patch.chapterNumber !== undefined) dbPatch.chapter_number = patch.chapterNumber
  if (Object.keys(dbPatch).length === 0) return { error: null }
  const { error } = await supabase.from('work_chapters').update(dbPatch).eq('id', chapterId)
  return { error: error ? error.message : null }
}

export async function recordChapterPriceRevisionRemote(input: {
  workId: string
  chapterId: string
  userId: string
  previousAmount: number
  previousCurrency: Currency
  nextAmount: number
  nextCurrency: Currency
  reason: string
}): Promise<{ revision: PriceRevision | null; error: string | null }> {
  if (!supabase) return { revision: null, error: 'Service indisponible.' }
  const { data, error } = await supabase
    .from('price_revisions')
    .insert({
      work_id: input.workId,
      chapter_id: input.chapterId,
      changed_by: input.userId,
      previous_price_cents: Math.max(0, Math.round(input.previousAmount)),
      previous_currency: input.previousCurrency,
      next_price_cents: Math.max(0, Math.round(input.nextAmount)),
      next_currency: input.nextCurrency,
      reason: input.reason.trim() || 'Révision du prix du chapitre',
    })
    .select('id, created_at')
    .single()

  if (error || !data) return { revision: null, error: error?.message ?? 'Échec journalisation révision.' }

  return {
    revision: {
      id: data.id,
      chapterId: input.chapterId,
      changedAt: new Date(data.created_at).getTime(),
      previousAmount: input.previousAmount,
      previousCurrency: input.previousCurrency,
      nextAmount: input.nextAmount,
      nextCurrency: input.nextCurrency,
      reason: input.reason.trim() || 'Révision du prix du chapitre',
    },
    error: null,
  }
}

export async function deleteRemoteChapter(chapterId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: null }
  const { error } = await supabase.from('work_chapters').delete().eq('id', chapterId)
  if (!error) return { error: null }
  if (error.code === '23503' || error.message.toLowerCase().includes('foreign key')) {
    return {
      error:
        'Impossible de supprimer ce chapitre car des lecteurs l’ont déjà acheté. Vous pouvez le repasser en brouillon.',
    }
  }
  return { error: error.message }
}

export async function persistChapterOrder(chapters: StudioChapter[]) {
  if (!supabase) return
  await Promise.all(
    chapters.map((ch, idx) =>
      supabase!.from('work_chapters').update({ chapter_number: idx + 1 }).eq('id', ch.id),
    ),
  )
}

export async function uploadPlatesToPrivateStorage(
  userId: string,
  workId: string,
  chapterId: string,
  startPageNumber: number,
  plates: StudioPlate[],
): Promise<StudioPlate[]> {
  if (!supabase) return plates
  const saved: StudioPlate[] = []

  for (let i = 0; i < plates.length; i += 1) {
    const plate = plates[i]
    const pageNumber = startPageNumber + i
    let storagePath = plate.src

    if (plate.src.startsWith('data:')) {
      const blob = dataUrlToBlob(plate.src)
      const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg'
      const objectPath = `${userId}/${workId}/${chapterId}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}.${ext}`
      const { error: upErr } = await supabase.storage.from('work-pages').upload(objectPath, blob, {
        contentType: blob.type,
        upsert: false,
      })
      if (upErr) throw new Error(`Échec upload planche ${pageNumber} : ${upErr.message}`)
      storagePath = objectPath
    }

    const { data: row, error: insErr } = await supabase
      .from('work_pages')
      .insert({
        chapter_id: chapterId,
        work_id: workId,
        page_number: pageNumber,
        storage_path: storagePath,
        file_name: plate.name,
        origin: plate.origin,
        from_double_spread: Boolean(plate.fromDoubleSpread),
        maybe_blank: Boolean(plate.maybeBlank),
      })
      .select('id')
      .single()

    if (insErr || !row) throw new Error(insErr?.message ?? 'Échec enregistrement planche.')

    saved.push({
      ...plate,
      id: row.id,
      storagePath,
    })
  }

  return saved
}

export async function deleteRemotePlate(plateId: string, storagePath?: string) {
  if (!supabase) return
  await supabase.from('work_pages').delete().eq('id', plateId)
  if (storagePath && !storagePath.startsWith('/') && !storagePath.startsWith('https://')) {
    await supabase.storage.from('work-pages').remove([storagePath])
  }
}

export async function persistPlateOrder(plates: StudioPlate[]) {
  if (!supabase) return
  await Promise.all(
    plates.map((pl, idx) => supabase!.from('work_pages').update({ page_number: idx + 1 }).eq('id', pl.id)),
  )
}

// ============================================================================
// 6b. CREATOR PROMO CODES (Private owner CRUD — verified server-side at checkout)
// ============================================================================
const PROMO_CODE_REGEX = /^[A-Z0-9_-]{3,24}$/

type DbPromoRow = {
  id: string
  creator_id: string
  work_id: string | null
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  discount_currency: Currency
  max_uses: number | null
  uses_count: number
  expires_at: string | null
  active: boolean
  created_at: string
}

function mapPromoRow(row: DbPromoRow): PromoCodeRecord {
  return {
    id: row.id,
    creatorId: row.creator_id,
    workId: row.work_id ?? null,
    code: row.code,
    discountType: row.discount_type === 'fixed' ? 'fixed' : 'percent',
    discountValue: row.discount_value,
    discountCurrency: (row.discount_currency ?? 'XOF') as Currency,
    maxUses: row.max_uses ?? null,
    usesCount: row.uses_count ?? 0,
    expiresAt: row.expires_at ?? null,
    active: Boolean(row.active),
    createdAt: new Date(row.created_at).getTime(),
  }
}

export async function fetchMyPromoCodes(userId: string): Promise<PromoCodeRecord[]> {
  if (!supabase) return []
  const { data: creator } = await supabase
    .from('creators')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  if (!creator) return []

  const { data, error } = await supabase
    .from('promo_codes')
    .select('id, creator_id, work_id, code, discount_type, discount_value, discount_currency, max_uses, uses_count, expires_at, active, created_at')
    .eq('creator_id', creator.id)
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return (data as DbPromoRow[]).map(mapPromoRow)
}

export async function createCreatorPromoCodeRemote(
  userId: string,
  displayName: string,
  input: {
    code: string
    workId: string | null
    discountType: 'percent' | 'fixed'
    discountValue: number
    discountCurrency: Currency
    maxUses: number | null
    expiresAt: string | null
  },
): Promise<{ promo: PromoCodeRecord | null; error: string | null }> {
  if (!supabase) return { promo: null, error: 'Service indisponible.' }
  const normalizedCode = input.code.trim().toUpperCase()
  if (!PROMO_CODE_REGEX.test(normalizedCode)) {
    return {
      promo: null,
      error: 'Code promo invalide : utilisez 3 à 24 caractères (lettres majuscules, chiffres, - ou _).',
    }
  }
  const cleanValue = Math.round(input.discountValue)
  if (input.discountType === 'percent' && (cleanValue < 5 || cleanValue > 90)) {
    return { promo: null, error: 'Une remise en pourcentage doit être comprise entre 5 % et 90 %.' }
  }
  if (input.discountType === 'fixed' && cleanValue <= 0) {
    return { promo: null, error: 'Le montant de réduction fixe doit être supérieur à 0.' }
  }
  if (input.maxUses !== null && (!Number.isInteger(input.maxUses) || input.maxUses < 1)) {
    return { promo: null, error: 'La limite d’utilisations doit être au moins égale à 1.' }
  }

  let creatorId: string
  try {
    const rec = await ensureCreatorRecord(userId, displayName)
    creatorId = rec.creatorId
  } catch (err) {
    return { promo: null, error: err instanceof Error ? err.message : 'Profil créateur introuvable.' }
  }

  const { data, error } = await supabase
    .from('promo_codes')
    .insert({
      creator_id: creatorId,
      work_id: input.workId || null,
      code: normalizedCode,
      discount_type: input.discountType,
      discount_value: cleanValue,
      discount_currency: input.discountCurrency,
      max_uses: input.maxUses,
      expires_at: input.expiresAt ? new Date(input.expiresAt).toISOString() : null,
      active: true,
    })
    .select('id, creator_id, work_id, code, discount_type, discount_value, discount_currency, max_uses, uses_count, expires_at, active, created_at')
    .single()

  if (error || !data) {
    if (error?.code === '23505') {
      return { promo: null, error: 'Vous utilisez déjà ce code promo. Choisissez un autre nom.' }
    }
    return { promo: null, error: error?.message ?? 'Impossible de créer ce code promo.' }
  }

  return { promo: mapPromoRow(data as DbPromoRow), error: null }
}

export async function toggleCreatorPromoCodeRemote(
  promoId: string,
  active: boolean,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }
  const { error } = await supabase.from('promo_codes').update({ active }).eq('id', promoId)
  return { error: error ? error.message : null }
}

export async function deleteCreatorPromoCodeRemote(promoId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Service indisponible.' }
  const { error } = await supabase.from('promo_codes').delete().eq('id', promoId)
  return { error: error ? error.message : null }
}

// ============================================================================
// 7. WEB LABEL ADMIN MODERATION QUEUE (/admin)
// ============================================================================
export async function fetchAdminReviewQueue(): Promise<AdminReviewItem[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('works')
    .select(
      'id, slug, title, creator_name, genre, cover_url, summary, status, first_approved_at, review_note, chapter_count, page_count, updated_at, work_chapters (id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, plate_count)',
    )
    .order('updated_at', { ascending: false })

  if (error || !data) return []

  return data.map((w) => {
    const chRows = (
      (w.work_chapters ?? []) as Array<{
        id: string
        chapter_number: number
        title: string
        summary?: string | null
        status?: 'draft' | 'published' | null
        is_free: boolean
        price_amount?: number | null
        price_currency?: Currency | null
        free_preview_pages?: number | null
        plate_count: number
      }>
    )
      .slice()
      .sort((a, b) => a.chapter_number - b.chapter_number)

    return {
      id: w.id,
      slug: w.slug,
      title: w.title,
      creatorName: w.creator_name,
      genre: w.genre,
      coverUrl: w.cover_url || DEFAULT_COVER_SRC,
      summary: w.summary,
      status: w.status as StudioWorkStatus,
      firstApprovedAt: w.first_approved_at,
      reviewNote: w.review_note,
      chapterCount: w.chapter_count,
      pageCount: w.page_count,
      updatedAt: w.updated_at,
      chapters: chRows.map((c) => ({
        id: c.id,
        chapterNumber: c.chapter_number,
        title: c.title,
        summary: c.summary ?? '',
        status: (c.status === 'published' ? 'published' : 'draft') as 'draft' | 'published',
        isFree: Boolean(c.is_free) || (c.price_amount ?? 0) <= 0,
        priceAmount: c.price_amount ?? 0,
        priceCurrency: (c.price_currency ?? 'XOF') as Currency,
        freePreviewPages: c.free_preview_pages ?? 0,
        plateCount: c.plate_count,
      })),
    }
  })
}

export async function submitAdminReviewDecision(
  workId: string,
  decision: 'approve' | 'reject',
  reviewNote: string,
): Promise<{ ok: boolean; error: string | null }> {
  const res = await invokeEdgeFunction<{ ok: boolean }>(
    'admin-review-work',
    { work_id: workId, decision, review_note: reviewNote },
    true,
  )
  return { ok: Boolean(res.data?.ok), error: res.error }
}
