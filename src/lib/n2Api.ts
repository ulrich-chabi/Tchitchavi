import type { Creator, PricingModel, SubscriptionCadence, Work } from '../data/demoWorks'
import type { Currency } from '../data/i18n'
import type {
  PriceRevision,
  StudioChapter,
  StudioPlate,
  StudioProject,
  StudioWorkStatus,
  SubscriberPricePolicy,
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

export type ActiveSubscription = {
  id: string
  workId: string
  status: 'active' | 'cancelled' | 'expired'
  cadence: SubscriptionCadence
  priceEur: number
  lockedPriceEur: number
  pendingPriceEur: number | null
  pendingPriceEffectiveAt: string | null
  currentPeriodEnd: string
}

export type AdminReviewItem = {
  id: string
  title: string
  creatorName: string
  genre: string
  coverUrl: string
  summary: string
  pricingModel: PricingModel
  priceEur: number
  subscriptionCadence: SubscriptionCadence
  status: StudioWorkStatus
  firstApprovedAt: string | null
  reviewNote: string
  chapterCount: number
  pageCount: number
  isDemo: boolean
  updatedAt: string
  chapters: Array<{ id: string; chapterNumber: number; title: string; isFree: boolean; plateCount: number }>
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
  pricing_model: PricingModel
  price_cents: number
  subscription_cadence: SubscriptionCadence
  subscriber_price_policy: SubscriberPricePolicy
  status: StudioWorkStatus
  first_approved_at: string | null
  review_note: string
  chapter_count: number
  page_count: number
  popularity_rank: number
  is_featured: boolean
  is_demo: boolean
  updated_at: string
  work_chapters?: Array<{
    id: string
    chapter_number: number
    title: string
    status: 'draft' | 'published'
    is_free: boolean
    author_note: string
    plate_count: number
    updated_at: string
  }>
}

function mapDbWorkToPublicWork(row: DbWorkRow): Work {
  const publishedChapters = (row.work_chapters ?? [])
    .filter((ch) => ch.status === 'published')
    .sort((a, b) => a.chapter_number - b.chapter_number)

  const chaptersCount = Math.max(publishedChapters.length, row.chapter_count, 1)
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
    price: Math.round(row.price_cents) / 100,
    pricingModel: row.pricing_model,
    subscriptionCadence: row.pricing_model === 'subscription' ? row.subscription_cadence : undefined,
    chapters: chaptersCount,
    pages: Math.max(row.page_count, 1),
    description: row.summary || 'Récit illustré publié sur Afrocomics.',
    longDescription: row.summary || 'Récit illustré publié sur Afrocomics.',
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
    customChapters: publishedChapters.map((ch) => ({
      id: ch.id,
      chapterNumber: ch.chapter_number,
      title: ch.title,
      isFree: ch.is_free,
      plates: [],
    })),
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
        pricing_model, price_cents, subscription_cadence, subscriber_price_policy,
        status, first_approved_at, review_note, chapter_count, page_count,
        popularity_rank, is_featured, is_demo, updated_at,
        work_chapters (id, chapter_number, title, status, is_free, author_note, plate_count, updated_at)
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
    preferredCurrency: (profile.preferred_currency as Currency) || 'EUR',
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
// 3. READER LIBRARY SYNC (FAVORITES, FOLLOWS, PURCHASES, SUBSCRIPTIONS, PROGRESS)
// ============================================================================
export async function fetchUserLibraryData(userId: string) {
  if (!supabase) return null

  const [{ data: favs }, { data: follows }, { data: purchases }, { data: subs }, { data: progress }] =
    await Promise.all([
      supabase.from('favorites').select('work_id').eq('user_id', userId),
      supabase.from('creator_follows').select('creator_id, creators(display_name)').eq('user_id', userId),
      supabase.from('purchases').select('work_id').eq('user_id', userId).eq('status', 'paid'),
      supabase
        .from('subscriptions')
        .select(
          'id, work_id, status, cadence, price_cents, locked_price_cents, pending_price_cents, pending_price_effective_at, current_period_end',
        )
        .eq('user_id', userId)
        .eq('status', 'active'),
      supabase
        .from('reading_progress')
        .select('work_id, chapter_number, page_number, total_pages, updated_at')
        .eq('user_id', userId),
    ])

  const activeSubscriptions: ActiveSubscription[] = (subs ?? []).map((s) => ({
    id: s.id,
    workId: s.work_id,
    status: s.status as 'active',
    cadence: s.cadence as SubscriptionCadence,
    priceEur: s.price_cents / 100,
    lockedPriceEur: s.locked_price_cents / 100,
    pendingPriceEur: s.pending_price_cents != null ? s.pending_price_cents / 100 : null,
    pendingPriceEffectiveAt: s.pending_price_effective_at,
    currentPeriodEnd: s.current_period_end,
  }))

  const unlockedSet = new Set<string>([
    ...(purchases ?? []).map((p) => p.work_id),
    ...activeSubscriptions.map((s) => s.workId),
  ])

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
    unlockedIds: [...unlockedSet],
    activeSubscriptions,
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
// 4. PRIVATE READER CHAPTER PAGES (EDGE FUNCTION + 90s SIGNED URLS)
// ============================================================================
export async function fetchSecureChapterPages(
  workId: string,
  chapterNumber: number,
): Promise<{
  allowed: boolean
  chapter: { id: string; chapter_number: number; title: string; is_free: boolean } | null
  pages: Array<{ pageNumber: number; imageSrc: string }>
  error: string | null
}> {
  const res = await invokeEdgeFunction<{
    allowed: boolean
    chapter: { id: string; chapter_number: number; title: string; is_free: boolean } | null
    pages: Array<{ pageNumber: number; imageSrc: string }>
  }>('get-chapter-pages', { work_id: workId, chapter_number: chapterNumber }, false)

  if (res.error || !res.data) {
    return { allowed: false, chapter: null, pages: [], error: res.error ?? 'Chargement impossible.' }
  }
  return { ...res.data, error: null }
}

// ============================================================================
// 5. SERVER-SIDE SANDBOX CHECKOUT & SUBSCRIPTION CANCELLATION
// ============================================================================
export async function runSandboxCheckout(input: {
  workId: string
  currency: Currency
  paymentMethod: 'card' | 'paypal' | 'apple' | 'google'
}): Promise<{ ok: boolean; error: string | null }> {
  const res = await invokeEdgeFunction<{ ok: boolean }>(
    'checkout-sandbox',
    {
      action: 'checkout',
      work_id: input.workId,
      currency: input.currency,
      payment_method: input.paymentMethod,
    },
    true,
  )
  return { ok: Boolean(res.data?.ok), error: res.error }
}

export async function cancelSandboxSubscription(workId: string): Promise<{ ok: boolean; error: string | null }> {
  const res = await invokeEdgeFunction<{ ok: boolean }>(
    'checkout-sandbox',
    { action: 'cancel_subscription', work_id: workId },
    true,
  )
  return { ok: Boolean(res.data?.ok), error: res.error }
}

// ============================================================================
// 6. CREATOR STUDIO CRUD + PRIVATE STORAGE UPLOADS + PRICE REVISIONS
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
      pricing_model, price_cents, subscription_cadence, subscriber_price_policy,
      status, first_approved_at, review_note, chapter_count, page_count, updated_at,
      work_chapters (id, chapter_number, title, status, is_free, author_note, plate_count, updated_at),
      price_revisions (id, previous_model, previous_price_cents, previous_cadence, next_model, next_price_cents, next_cadence, reason, subscriber_policy, created_at)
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

  // Sign private Storage plates in batch for creator preview inside Studio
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
    const chapters: StudioChapter[] = ((w.work_chapters ?? []) as Array<{
      id: string
      chapter_number: number
      title: string
      status: 'draft' | 'published'
      is_free: boolean
      author_note: string
      updated_at: string
    }>)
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
        return {
          id: ch.id,
          chapterNumber: ch.chapter_number,
          title: ch.title,
          status: ch.status,
          isFree: ch.is_free,
          authorNote: ch.author_note,
          plates: chPages,
          updatedAt: new Date(ch.updated_at).getTime(),
        }
      })

    const revisions: PriceRevision[] = ((w.price_revisions ?? []) as Array<{
      id: string
      previous_model: PricingModel
      previous_price_cents: number
      previous_cadence: SubscriptionCadence | null
      next_model: PricingModel
      next_price_cents: number
      next_cadence: SubscriptionCadence | null
      reason: string
      subscriber_policy: SubscriberPricePolicy | null
      created_at: string
    }>)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        id: r.id,
        changedAt: new Date(r.created_at).getTime(),
        previousModel: r.previous_model,
        previousPrice: r.previous_price_cents / 100,
        previousCadence: r.previous_cadence ?? undefined,
        nextModel: r.next_model,
        nextPrice: r.next_price_cents / 100,
        nextCadence: r.next_cadence ?? undefined,
        reason: r.reason,
        subscriberPolicy: r.subscriber_policy ?? undefined,
      }))

    return {
      id: w.id,
      slug: w.slug,
      creatorId: w.creator_id,
      title: w.title,
      creator: w.creator_name,
      genre: w.genre,
      pricingModel: w.pricing_model as PricingModel,
      price: w.price_cents / 100,
      subscriptionCadence: w.subscription_cadence as SubscriptionCadence,
      subscriberPricePolicy: w.subscriber_price_policy as SubscriberPricePolicy,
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
  const uniqueSlug = `${slugify('nouvelle-oeuvre')}-${Date.now().toString(36)}`

  const { data: work, error: wErr } = await supabase
    .from('works')
    .insert({
      slug: uniqueSlug,
      creator_id: creator.creatorId,
      title: 'Nouvelle œuvre',
      creator_name: creator.displayName,
      genre: 'Action',
      summary: '',
      cover_url: '/artworks/cover-sable.jpg',
      accent_hex: '#25C4A4',
      pricing_model: 'subscription',
      price_cents: 249,
      subscription_cadence: 'daily-1',
      status: 'draft',
      is_demo: false,
    })
    .select('id, slug, updated_at')
    .single()

  if (wErr || !work) throw new Error(wErr?.message ?? 'Échec de création de l’œuvre.')

  const { data: ch, error: chErr } = await supabase
    .from('work_chapters')
    .insert({
      work_id: work.id,
      chapter_number: 1,
      title: 'Chapitre 1 — Ouverture',
      status: 'draft',
      is_free: true,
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
    title: 'Nouvelle œuvre',
    creator: creator.displayName,
    genre: 'Action',
    pricingModel: 'subscription',
    price: 2.49,
    subscriptionCadence: 'daily-1',
    subscriberPricePolicy: 'notice-30d',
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
        status: 'draft',
        isFree: true,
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
): Promise<{ status?: StudioWorkStatus; error: string | null }> {
  if (!supabase) return { error: 'Backend indisponible.' }

  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) dbPatch.title = patch.title.trim() || 'Sans titre'
  if (patch.creator !== undefined) dbPatch.creator_name = patch.creator.trim() || 'Créateur Afrocomics'
  if (patch.genre !== undefined) dbPatch.genre = patch.genre
  if (patch.summary !== undefined) dbPatch.summary = patch.summary
  if (patch.coverImage !== undefined) dbPatch.cover_url = patch.coverImage
  if (patch.accentHex !== undefined) dbPatch.accent_hex = patch.accentHex
  if (patch.pricingModel !== undefined) dbPatch.pricing_model = patch.pricingModel
  if (patch.price !== undefined) dbPatch.price_cents = Math.max(0, Math.round(patch.price * 100))
  if (patch.subscriptionCadence !== undefined) dbPatch.subscription_cadence = patch.subscriptionCadence
  if (patch.subscriberPricePolicy !== undefined) dbPatch.subscriber_price_policy = patch.subscriberPricePolicy
  if (patch.status !== undefined) dbPatch.status = patch.status

  if (Object.keys(dbPatch).length === 0) return { error: null }

  const { data, error } = await supabase
    .from('works')
    .update(dbPatch)
    .eq('id', projectId)
    .select('status, creator_id')
    .single()

  if (error) return { error: error.message }

  // Keep creator profile display_name in sync when the creator renames themselves on a work
  if (patch.creator !== undefined && data?.creator_id) {
    const cleanCreatorName = patch.creator.trim().slice(0, 80)
    if (cleanCreatorName) {
      await supabase.from('creators').update({ display_name: cleanCreatorName }).eq('id', data.creator_id)
    }
  }

  return { status: data?.status as StudioWorkStatus | undefined, error: null }
}

export async function reviseRemoteProjectPricing(
  project: StudioProject,
  userId: string,
  input: {
    pricingModel: PricingModel
    price: number
    subscriptionCadence: SubscriptionCadence
    reason: string
    subscriberPolicy?: SubscriberPricePolicy
  },
): Promise<{ revision: PriceRevision | null; error: string | null }> {
  if (!supabase) return { revision: null, error: 'Backend indisponible.' }

  const nextPriceCents = input.pricingModel === 'free' ? 0 : Math.max(0, Math.round(input.price * 100))
  const prevPriceCents = project.pricingModel === 'free' ? 0 : Math.max(0, Math.round(project.price * 100))

  const { error: updErr } = await supabase
    .from('works')
    .update({
      pricing_model: input.pricingModel,
      price_cents: nextPriceCents,
      subscription_cadence: input.subscriptionCadence,
      subscriber_price_policy: input.subscriberPolicy ?? project.subscriberPricePolicy ?? 'notice-30d',
    })
    .eq('id', project.id)

  if (updErr) return { revision: null, error: updErr.message }

  const changed =
    project.pricingModel !== input.pricingModel ||
    prevPriceCents !== nextPriceCents ||
    (input.pricingModel === 'subscription' && project.subscriptionCadence !== input.subscriptionCadence)

  if (project.status === 'published' && changed) {
    const { data: revRow, error: revErr } = await supabase
      .from('price_revisions')
      .insert({
        work_id: project.id,
        changed_by: userId,
        previous_model: project.pricingModel,
        previous_price_cents: prevPriceCents,
        previous_cadence: project.pricingModel === 'subscription' ? project.subscriptionCadence : null,
        next_model: input.pricingModel,
        next_price_cents: nextPriceCents,
        next_cadence: input.pricingModel === 'subscription' ? input.subscriptionCadence : null,
        reason: input.reason.trim() || 'Ajustement tarifaire par le créateur',
        subscriber_policy: input.subscriberPolicy ?? null,
      })
      .select('id, created_at')
      .single()

    if (revErr) return { revision: null, error: revErr.message }

    return {
      revision: {
        id: revRow.id,
        changedAt: new Date(revRow.created_at).getTime(),
        previousModel: project.pricingModel,
        previousPrice: prevPriceCents / 100,
        previousCadence: project.pricingModel === 'subscription' ? project.subscriptionCadence : undefined,
        nextModel: input.pricingModel,
        nextPrice: nextPriceCents / 100,
        nextCadence: input.pricingModel === 'subscription' ? input.subscriptionCadence : undefined,
        reason: input.reason.trim() || 'Ajustement tarifaire par le créateur',
        subscriberPolicy: input.subscriberPolicy,
      },
      error: null,
    }
  }

  return { revision: null, error: null }
}

export async function deleteRemoteStudioProject(projectId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Backend indisponible.' }
  const { error } = await supabase.from('works').delete().eq('id', projectId)
  if (!error) return { error: null }
  if (error.code === '23503' || error.message.toLowerCase().includes('foreign key')) {
    return {
      error:
        'Impossible de supprimer cette œuvre car des lecteurs l’ont déjà achetée ou suivie par abonnement. Vous pouvez la repasser en brouillon privé.',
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
      status: 'draft',
      is_free: nextNumber === 1,
      author_note: '',
      is_demo: false,
    })
    .select('id, chapter_number, title, status, is_free, author_note, updated_at')
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Échec d’ajout du chapitre.')
  return {
    id: data.id,
    chapterNumber: data.chapter_number,
    title: data.title,
    status: data.status as 'draft' | 'published',
    isFree: data.is_free,
    authorNote: data.author_note,
    plates: [],
    updatedAt: new Date(data.updated_at).getTime(),
  }
}

export async function updateRemoteChapter(chapterId: string, patch: Partial<StudioChapter>) {
  if (!supabase) return
  const dbPatch: Record<string, unknown> = {}
  if (patch.title !== undefined) dbPatch.title = patch.title.trim() || 'Chapitre sans titre'
  if (patch.status !== undefined) dbPatch.status = patch.status
  if (patch.isFree !== undefined) dbPatch.is_free = patch.isFree
  if (patch.authorNote !== undefined) dbPatch.author_note = patch.authorNote
  if (patch.chapterNumber !== undefined) dbPatch.chapter_number = patch.chapterNumber
  if (Object.keys(dbPatch).length === 0) return
  await supabase.from('work_chapters').update(dbPatch).eq('id', chapterId)
}

export async function deleteRemoteChapter(chapterId: string) {
  if (!supabase) return
  await supabase.from('work_chapters').delete().eq('id', chapterId)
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
      'id, title, creator_name, genre, cover_url, summary, pricing_model, price_cents, subscription_cadence, status, first_approved_at, review_note, chapter_count, page_count, is_demo, updated_at, work_chapters (id, chapter_number, title, is_free, plate_count)',
    )
    .order('updated_at', { ascending: false })

  if (error || !data) return []

  return data.map((w) => {
    const chRows = (
      (w.work_chapters ?? []) as Array<{
        id: string
        chapter_number: number
        title: string
        is_free: boolean
        plate_count: number
      }>
    )
      .slice()
      .sort((a, b) => a.chapter_number - b.chapter_number)

    return {
      id: w.id,
      title: w.title,
      creatorName: w.creator_name,
      genre: w.genre,
      coverUrl: w.cover_url || '/artworks/cover-niani.jpg',
      summary: w.summary,
      pricingModel: w.pricing_model as PricingModel,
      priceEur: w.price_cents / 100,
      subscriptionCadence: w.subscription_cadence as SubscriptionCadence,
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
        isFree: c.is_free,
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
