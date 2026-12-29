import type { Creator, Work } from '../data/demoWorks'
import { amountToXof, type Currency } from '../data/i18n'
import type {
  PriceRevision,
  StudioChapter,
  StudioPlate,
  StudioProject,
  StudioWorkStatus,
} from '../data/studioTypes'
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
}

export type PurchasedChapterRecord = {
  id: string
  workId: string
  chapterId: string | null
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
  isDemo: boolean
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
  pricing_model: 'free' | 'purchase' | 'subscription'
  price_cents: number
  status: StudioWorkStatus
  first_approved_at: string | null
  review_note: string
  chapter_count: number
  page_count: number
  popularity_rank: number
  is_featured: boolean
  is_demo: boolean
  updated_at: string
  work_chapters?: DbChapterRow[]
}

function mapDbWorkToPublicWork(row: DbWorkRow): Work {
  const publishedChapters = (row.work_chapters ?? [])
    .filter((ch) => ch.status === 'published' && ((ch.plate_count ?? 0) > 0 || row.is_demo))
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
    coverImage: row.cover_url || '/artworks/cover-niani.jpg',
    accentHex: row.accent_hex || '#FF5336',
    status: 'ongoing',
    is_demo: row.is_demo,
    popularityRank: row.popularity_rank,
    featured: row.is_featured,
    reader_effect: 'fade',
    verifiedByWebLabel: Boolean(row.first_approved_at),
    customChapters: mappedChapters,
  }
}

async function invokeEdgeFunction<T>(
  name: string,
  body: Record<string, unknown>,
  requireAuth = false,
): Promise<{ data: T | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Backend Supabase non configuré.' }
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

    const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    if (!response.ok) {
      return {
        data: null,
        error: payload?.error ?? `Erreur serveur (${response.status}).`,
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
  if (!supabase) throw new Error('Supabase non configuré')

  const [{ data: creatorRows, error: cErr }, { data: workRows, error: wErr }] = await Promise.all([
    supabase
      .from('creators')
      .select('id, display_name, bio, city, country, avatar_url, accent_hex, is_demo')
      .eq('status', 'published')
      .order('display_name', { ascending: true }),
    supabase
      .from('works')
      .select(
        `
        id, slug, creator_id, title, creator_name, genre, summary, cover_url, accent_hex,
        pricing_model, price_cents, status, first_approved_at, review_note,
        chapter_count, page_count, popularity_rank, is_featured, is_demo, updated_at,
        work_chapters (id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, author_note, plate_count, updated_at)
      `,
      )
      .eq('status', 'published')
      .order('popularity_rank', { ascending: true })
      .order('created_at', { ascending: false }),
  ])

  if (cErr) throw cErr
  if (wErr) throw wErr

  const creators: Creator[] = (creatorRows ?? []).map((c) => ({
    id: c.id,
    name: c.display_name,
    bio: c.bio,
    city: c.city,
    country: c.country,
    avatarArt: c.avatar_url || '/artworks/cover-niani.jpg',
    accentHex: c.accent_hex || '#FF5336',
    is_demo: c.is_demo,
  }))

  const works: Work[] = ((workRows ?? []) as unknown as DbWorkRow[]).map(mapDbWorkToPublicWork)
  return { works, creators }
}

// ============================================================================
// 2. USER PROFILE & CREATOR PROVISIONING
// ============================================================================
export async function fetchUserProfile(userId: string, email: string): Promise<UserProfile | null> {
  if (!supabase) return null

  const [{ data: profile }, { data: creator }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, role, display_name, preferred_currency')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('creators')
      .select('id, display_name')
      .eq('profile_id', userId)
      .maybeSingle(),
  ])

  if (!profile) return null
  return {
    id: profile.id,
    email,
    role: (profile.role as UserRole) ?? 'reader',
    displayName: profile.display_name || email.split('@')[0] || 'Lecteur',
    preferredCurrency: (profile.preferred_currency as Currency) || 'XOF',
    creatorId: creator?.id ?? null,
    creatorDisplayName: creator?.display_name ?? null,
  }
}

export async function updateUserProfile(
  userId: string,
  patch: { displayName?: string; preferredCurrency?: Currency },
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Backend indisponible.' }
  const updatePayload: Record<string, string> = {}
  if (patch.displayName !== undefined) updatePayload.display_name = patch.displayName.trim().slice(0, 80)
  if (patch.preferredCurrency !== undefined) updatePayload.preferred_currency = patch.preferredCurrency

  const { error } = await supabase.from('profiles').update(updatePayload).eq('id', userId)
  return { error: error ? error.message : null }
}

export async function ensureCreatorRecord(
  userId: string,
  displayName: string,
): Promise<{ creatorId: string; displayName: string }> {
  if (!supabase) throw new Error('Backend indisponible.')
  const { data: existing } = await supabase
    .from('creators')
    .select('id, display_name')
    .eq('profile_id', userId)
    .maybeSingle()

  if (existing) {
    return { creatorId: existing.id, displayName: existing.display_name }
  }

  const cleanName = displayName.trim().slice(0, 80) || 'Créateur Afrocomics'
  const { data: created, error } = await supabase
    .from('creators')
    .insert({
      profile_id: userId,
      display_name: cleanName,
      bio: 'Créateur indépendant publiant sur Afrocomics.',
      avatar_url: '/artworks/cover-niani.jpg',
      status: 'draft',
      is_demo: false,
    })
    .select('id, display_name')
    .single()

  if (error || !created) throw new Error(error?.message ?? 'Impossible de créer le profil créateur.')
  return { creatorId: created.id, displayName: created.display_name }
}

// ============================================================================
// 3. READER LIBRARY SYNC (CHAPTER PURCHASES, FAVORITES, FOLLOWS, PROGRESS)
// ============================================================================
export async function fetchUserLibraryData(userId: string) {
  if (!supabase) return null

  const [{ data: favs }, { data: follows }, { data: purchases }, { data: progress }] = await Promise.all([
    supabase.from('favorites').select('work_id').eq('user_id', userId),
    supabase.from('creator_follows').select('creator_id, creators(display_name)').eq('user_id', userId),
    supabase
      .from('purchases')
      .select(
        'id, work_id, chapter_id, amount_cents, currency, paid_at, works(id, title, slug, cover_url, creator_name), work_chapters(id, chapter_number, title)',
      )
      .eq('user_id', userId)
      .eq('status', 'paid')
      .order('paid_at', { ascending: false }),
    supabase
      .from('reading_progress')
      .select('work_id, chapter_number, page_number, total_pages, updated_at')
      .eq('user_id', userId),
  ])

  const purchasedChapters: PurchasedChapterRecord[] = (purchases ?? []).map((p) => {
    const workJoin = (Array.isArray(p.works) ? p.works[0] : p.works) as
      | { title?: string; slug?: string; cover_url?: string; creator_name?: string }
      | null
      | undefined
    const chapJoin = (Array.isArray(p.work_chapters) ? p.work_chapters[0] : p.work_chapters) as
      | { chapter_number?: number; title?: string }
      | null
      | undefined
    return {
      id: p.id,
      workId: p.work_id,
      chapterId: p.chapter_id ?? null,
      amountMinor: p.amount_cents ?? 0,
      currency: (p.currency as Currency) ?? 'XOF',
      paidAt: p.paid_at ?? new Date().toISOString(),
      workTitle: workJoin?.title,
      workSlug: workJoin?.slug,
      workCoverUrl: workJoin?.cover_url,
      workCreator: workJoin?.creator_name,
      chapterNumber: chapJoin?.chapter_number,
      chapterTitle: chapJoin?.title,
    }
  })

  const unlockedChapterIds = [
    ...new Set(purchasedChapters.map((p) => p.chapterId).filter((id): id is string => Boolean(id))),
  ]
  const unlockedWorkIds = [...new Set(purchasedChapters.map((p) => p.workId))]

  const followedNames: string[] = []
  for (const row of follows ?? []) {
    const cr = Array.isArray(row.creators) ? row.creators[0] : row.creators
    const name = (cr as { display_name?: string } | null)?.display_name
    if (name) followedNames.push(name)
  }

  const progressMap: Record<
    string,
    { chapter: number; page: number; totalPages: number; updatedAt: number }
  > = {}
  for (const row of progress ?? []) {
    progressMap[row.work_id] = {
      chapter: row.chapter_number,
      page: row.page_number,
      totalPages: row.total_pages,
      updatedAt: new Date(row.updated_at).getTime(),
    }
  }

  return {
    favoriteIds: (favs ?? []).map((f) => f.work_id),
    followedCreators: followedNames,
    unlockedIds: unlockedWorkIds,
    unlockedChapterIds,
    purchasedChapters,
    progressByWork: progressMap,
  }
}

export async function setFavoriteRemote(userId: string, workId: string, add: boolean) {
  if (!supabase) return
  if (add) {
    await supabase
      .from('favorites')
      .upsert({ user_id: userId, work_id: workId }, { onConflict: 'user_id,work_id', ignoreDuplicates: true })
  } else {
    await supabase.from('favorites').delete().eq('user_id', userId).eq('work_id', workId)
  }
}

export async function setCreatorFollowRemote(userId: string, creatorId: string, add: boolean) {
  if (!supabase) return
  if (add) {
    await supabase
      .from('creator_follows')
      .upsert({ user_id: userId, creator_id: creatorId }, { onConflict: 'user_id,creator_id', ignoreDuplicates: true })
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
      chapter_number: chapter,
      page_number: page,
      total_pages: Math.max(totalPages, 1),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,work_id' },
  )
}

// ============================================================================
// 4. PRIVATE READER CHAPTER PAGES (EDGE FUNCTION + 90s SIGNED URLS + TEASER)
// ============================================================================
export async function fetchSecureChapterPages(
  workId: string,
  chapterNumber: number,
  chapterId?: string,
): Promise<{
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
}> {
  const res = await invokeEdgeFunction<{
    allowed: boolean
    preview_only?: boolean
    total_pages?: number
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
  }>('get-chapter-pages', { work_id: workId, chapter_number: chapterNumber, chapter_id: chapterId }, false)

  if (res.error || !res.data) {
    return {
      allowed: false,
      previewOnly: false,
      totalPages: 0,
      chapter: null,
      pages: [],
      error: res.error ?? 'Chargement impossible.',
    }
  }
  return {
    allowed: res.data.allowed,
    previewOnly: Boolean(res.data.preview_only),
    totalPages: res.data.total_pages ?? res.data.pages.length,
    chapter: res.data.chapter,
    pages: res.data.pages,
    error: null,
  }
}

// ============================================================================
// 5. SERVER-SIDE SANDBOX CHAPTER CHECKOUT
// ============================================================================
export async function runSandboxChapterCheckout(input: {
  workId: string
  chapterId: string
  currency: Currency
  paymentMethod: 'card' | 'paypal' | 'apple' | 'google'
}): Promise<{ ok: boolean; error: string | null }> {
  const res = await invokeEdgeFunction<{ ok: boolean }>(
    'checkout-sandbox',
    {
      action: 'checkout',
      work_id: input.workId,
      chapter_id: input.chapterId,
      currency: input.currency,
      payment_method: input.paymentMethod,
    },
    true,
  )
  return { ok: Boolean(res.data?.ok), error: res.error }
}

// ============================================================================
// 6. CREATOR STUDIO CRUD + PRIVATE STORAGE UPLOADS + CHAPTER PRICE REVISIONS
// ============================================================================
function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/data:([^;]+);/)?.[1] || 'image/jpeg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export async function uploadCoverToStorage(
  userId: string,
  workId: string,
  dataUrl: string,
): Promise<string> {
  if (!supabase) return dataUrl
  const blob = dataUrlToBlob(dataUrl)
  const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg'
  const path = `${userId}/${workId}/cover-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('work-covers').upload(path, blob, {
    contentType: blob.type,
    upsert: true,
  })
  if (error) throw new Error(`Upload couverture échoué : ${error.message}`)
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
    .filter((p) => !p.startsWith('/artworks/') && !p.startsWith('https://'))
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
                p.storage_path.startsWith('/artworks/') || p.storage_path.startsWith('https://')
                  ? p.storage_path
                  : signedMap.get(p.storage_path) ?? '/artworks/page-niani-01.jpg',
              name: p.file_name || `planche-${p.page_number}.jpg`,
              origin: p.origin as 'upload' | 'pdf' | 'preset',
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
      coverImage: w.cover_url || '/artworks/cover-niani.jpg',
      accentHex: w.accent_hex || '#FF5336',
      status: w.status as StudioWorkStatus,
      firstApprovedAt: w.first_approved_at,
      reviewNote: w.review_note,
      chapters,
      updatedAt: new Date(w.updated_at).getTime(),
    }
  })
}

export async function createRemoteStudioProject(
  userId: string,
  displayName: string,
): Promise<StudioProject> {
  if (!supabase) throw new Error('Backend indisponible.')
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
      cover_url: '/artworks/cover-sable.jpg',
      accent_hex: '#25C4A4',
      pricing_model: 'purchase',
      price_cents: 0,
      status: 'draft',
      is_demo: false,
    })
    .select('id, slug, updated_at')
    .single()

  if (wErr || !work) throw new Error(wErr?.message ?? 'Échec de création de la série.')

  const { data: ch, error: chErr } = await supabase
    .from('work_chapters')
    .insert({
      work_id: work.id,
      chapter_number: 1,
      title: 'Chapitre 1 — Ouverture',
      summary: '',
      status: 'draft',
      is_free: false,
      price_amount: 1500,
      price_currency: 'XOF',
      free_preview_pages: 2,
      author_note: '',
      is_demo: false,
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
    coverImage: '/artworks/cover-sable.jpg',
    accentHex: '#25C4A4',
    status: 'draft',
    firstApprovedAt: null,
    reviewNote: '',
    updatedAt: new Date(work.updated_at).getTime(),
    chapters: [
      {
        id: ch.id,
        chapterNumber: 1,
        title: 'Chapitre 1 — Ouverture',
        summary: '',
        status: 'draft',
        isFree: false,
        priceAmount: 1500,
        priceCurrency: 'XOF',
        freePreviewPages: 2,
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
  if (!supabase) return { error: 'Backend indisponible.' }

  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) {
    const cleanTitle = patch.title.trim() || 'Sans titre'
    dbPatch.title = cleanTitle
    // Keep Ads sales URL clean and human-readable before 1st approval, then freeze forever
    if (options?.canUpdateSlug) {
      dbPatch.slug = `${slugify(cleanTitle)}-${projectId.slice(0, 6)}`
    }
  }
  if (patch.creator !== undefined) dbPatch.creator_name = patch.creator.trim() || 'Créateur Afrocomics'
  if (patch.genre !== undefined) dbPatch.genre = patch.genre
  if (patch.summary !== undefined) dbPatch.summary = patch.summary
  if (patch.coverImage !== undefined) dbPatch.cover_url = patch.coverImage
  if (patch.accentHex !== undefined) dbPatch.accent_hex = patch.accentHex
  if (patch.status !== undefined) dbPatch.status = patch.status

  if (Object.keys(dbPatch).length === 0) return { error: null }

  const { data, error } = await supabase
    .from('works')
    .update(dbPatch)
    .eq('id', projectId)
    .select('status, slug, creator_id')
    .single()

  if (error) return { error: error.message }

  if (patch.creator !== undefined && data?.creator_id) {
    const cleanCreatorName = patch.creator.trim().slice(0, 80)
    if (cleanCreatorName) {
      await supabase.from('creators').update({ display_name: cleanCreatorName }).eq('id', data.creator_id)
    }
  }

  return {
    status: data?.status as StudioWorkStatus | undefined,
    slug: typeof data?.slug === 'string' ? data.slug : undefined,
    error: null,
  }
}

export async function deleteRemoteStudioProject(projectId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Backend indisponible.' }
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

export async function addRemoteChapter(projectId: string, nextNumber: number): Promise<StudioChapter> {
  if (!supabase) throw new Error('Backend indisponible.')
  const { data, error } = await supabase
    .from('work_chapters')
    .insert({
      work_id: projectId,
      chapter_number: nextNumber,
      title: `Chapitre ${nextNumber}`,
      summary: '',
      status: 'draft',
      is_free: false,
      price_amount: 1500,
      price_currency: 'XOF',
      free_preview_pages: nextNumber === 1 ? 2 : 0,
      author_note: '',
      is_demo: false,
    })
    .select(
      'id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, author_note, updated_at',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Échec d’ajout du chapitre.')
  return {
    id: data.id,
    chapterNumber: data.chapter_number,
    title: data.title,
    summary: data.summary ?? '',
    status: data.status as 'draft' | 'published',
    isFree: Boolean(data.is_free),
    priceAmount: data.price_amount ?? 0,
    priceCurrency: (data.price_currency ?? 'XOF') as Currency,
    freePreviewPages: data.free_preview_pages ?? 0,
    authorNote: data.author_note,
    plates: [],
    updatedAt: new Date(data.updated_at).getTime(),
  }
}

export async function updateRemoteChapter(chapterId: string, patch: Partial<StudioChapter>) {
  if (!supabase) return { error: null as string | null }
  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) dbPatch.title = patch.title.trim() || 'Chapitre sans titre'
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
  if (Object.keys(dbPatch).length === 0) return { error: null as string | null }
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
  if (!supabase) return { revision: null, error: 'Backend indisponible.' }
  const { data, error } = await supabase
    .from('price_revisions')
    .insert({
      work_id: input.workId,
      chapter_id: input.chapterId,
      changed_by: input.userId,
      previous_model: input.previousAmount <= 0 ? 'free' : 'purchase',
      previous_price_cents: Math.max(0, Math.round(input.previousAmount)),
      previous_currency: input.previousCurrency,
      next_model: input.nextAmount <= 0 ? 'free' : 'purchase',
      next_price_cents: Math.max(0, Math.round(input.nextAmount)),
      next_currency: input.nextCurrency,
      reason: input.reason.trim() || 'Révision du prix du chapitre',
    })
    .select('id, created_at')
    .single()

  if (error || !data) return { revision: null, error: error?.message ?? 'Échec journal révision.' }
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
        is_demo: false,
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
  if (storagePath && !storagePath.startsWith('/artworks/') && !storagePath.startsWith('https://')) {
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
// 7. WEB LABEL ADMIN MODERATION QUEUE (/admin)
// ============================================================================
export async function fetchAdminReviewQueue(): Promise<AdminReviewItem[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('works')
    .select(
      'id, slug, title, creator_name, genre, cover_url, summary, status, first_approved_at, review_note, chapter_count, page_count, is_demo, updated_at, work_chapters (id, chapter_number, title, summary, status, is_free, price_amount, price_currency, free_preview_pages, plate_count)',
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
      coverUrl: w.cover_url || '/artworks/cover-niani.jpg',
      summary: w.summary,
      status: w.status as StudioWorkStatus,
      firstApprovedAt: w.first_approved_at,
      reviewNote: w.review_note,
      chapterCount: w.chapter_count,
      pageCount: w.page_count,
      isDemo: w.is_demo,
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
