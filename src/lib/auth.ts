import { createClient, type User } from '@supabase/supabase-js'
import type { Work } from '../data/demoWorks'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const authClient = supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null

export type AuthResult = { user: User | null; needsEmailConfirmation: boolean }

export async function fetchProfileRole(userId: string): Promise<'reader' | 'creator' | 'admin'> {
  if (!authClient) return 'reader'
  const { data, error } = await authClient.from('profiles').select('role').eq('id', userId).single()
  if (error) throw error
  return data.role as 'reader' | 'creator' | 'admin'
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!authClient) throw new Error('Les comptes nécessitent une configuration Supabase.')
  const { data, error } = await authClient.auth.signInWithPassword({ email, password })
  if (error) throw error
  return { user: data.user, needsEmailConfirmation: false }
}

export async function signUp(email: string, password: string, displayName: string): Promise<AuthResult> {
  if (!authClient) throw new Error('Les comptes nécessitent une configuration Supabase.')
  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName, preferred_language: 'fr' } },
  })
  if (error) throw error
  return { user: data.user, needsEmailConfirmation: !data.session }
}

export async function requestPasswordReset(email: string) {
  if (!authClient) throw new Error('La récupération nécessite Supabase.')
  const { error } = await authClient.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
  if (error) throw error
}

export async function updateAccountPassword(password: string) {
  if (!authClient) throw new Error('La modification du mot de passe nécessite Supabase.')
  const { error } = await authClient.auth.updateUser({ password })
  if (error) throw error
}

export async function signOut() {
  if (!authClient) return
  const { error } = await authClient.auth.signOut()
  if (error) throw error
}

export type LibraryWork = { id: string; title: string; creator_name: string; added_at: string; page_number: number | null; chapter_id: string | null; progress_percent: number | null; work: Work }
export type ReaderPreorder = { id: string; work_id: string; status: 'paid' | 'fulfilled' | 'cancelled' | 'refunded' | 'pending'; amount: number; currency: string; created_at: string; work_title: string }
export type ReaderShelf = { id: string; name: string; is_public: boolean; works: Work[] }
export type ReaderPublicProfile = { handle: string; display_name: string; biography: string; shelves: ReaderShelf[] }

function mapCatalogWork(row: any): Work {
  return {
    id: row.id,
    title: row.title,
    creator: row.creator_name,
    country: row.country,
    genre: row.genre,
    format: row.format,
    language: row.language,
    price: row.price,
    chapters: row.chapter_count,
    pages: row.page_count,
    description: row.description,
    longDescription: row.long_description,
    art: row.cover_style,
    mark: row.cover_mark,
    is_demo: row.is_demo,
    reader_effect: row.reader_effect,
  }
}

const workSelection = 'id,title,creator_name,country,genre,format,language,price,chapter_count,page_count,description,long_description,cover_style,cover_mark,is_demo,reader_effect'
type CatalogWorkRow = { id: string; title: string; creator_name: string; country: string; genre: string; format: string; language: string; price: number; chapter_count: number; page_count: number; description: string; long_description: string; cover_style: string; cover_mark: string; is_demo: boolean; reader_effect: 'none' | 'fade' | 'slide' }

export async function fetchLibrary(): Promise<LibraryWork[]> {
  if (!authClient) return []
  const { data, error } = await authClient
    .from('library_entries')
    .select('work_id, added_at, works(' + workSelection + ')')
    .order('added_at', { ascending: false })
  if (error) throw error
  const rows = (data ?? []) as unknown as Array<{ work_id: string; added_at: string; works: CatalogWorkRow | CatalogWorkRow[] | null }>
  const entries = rows.flatMap((entry) => {
    const work = Array.isArray(entry.works) ? entry.works[0] : entry.works
    if (!work) return []
    const libraryWork = mapCatalogWork(work)
    return [{ id: libraryWork.id, title: libraryWork.title, creator_name: libraryWork.creator, added_at: entry.added_at, page_number: null as number | null, chapter_id: null as string | null, progress_percent: null as number | null, work: libraryWork }]
  })
  if (!entries.length) return entries
  const { data: progress, error: progressError } = await authClient
    .from('reading_progress')
    .select('work_id,page_number,chapter_id,progress_percent')
    .in('work_id', entries.map((entry) => entry.id))
  if (progressError) throw progressError
  const progressByWork = new Map((progress ?? []).map((item) => [item.work_id, item]))
  return entries.map((entry) => ({
    ...entry,
    page_number: progressByWork.get(entry.id)?.page_number ?? null,
    chapter_id: progressByWork.get(entry.id)?.chapter_id ?? null,
    progress_percent: progressByWork.get(entry.id)?.progress_percent ?? null,
  }))
}

export async function fetchReaderPreorders(): Promise<ReaderPreorder[]> {
  if (!authClient) return []
  const { data, error } = await authClient.from('preorders')
    .select('id,work_id,status,amount,currency,created_at,works(title)')
    .order('created_at', { ascending: false }).limit(50)
  if (error) throw error
  return (data ?? []).map((row: any) => ({
    id: row.id, work_id: row.work_id, status: row.status, amount: row.amount,
    currency: row.currency, created_at: row.created_at, work_title: row.works?.title ?? 'Œuvre en préparation',
  })) as ReaderPreorder[]
}

export async function fetchFavorites(): Promise<Work[]> {
  if (!authClient) return []
  const { data, error } = await authClient.from('favorites').select('work_id,works(' + workSelection + ')').order('created_at', { ascending: false })
  if (error) throw error
  const rows = (data ?? []) as unknown as Array<{ work_id: string; works: CatalogWorkRow | CatalogWorkRow[] | null }>
  return rows.flatMap((entry) => {
    const work = Array.isArray(entry.works) ? entry.works[0] : entry.works
    return work ? [mapCatalogWork(work)] : []
  })
}

export async function fetchReaderShelves(): Promise<ReaderShelf[]> {
  if (!authClient) return []
  const { data: shelves, error: shelfError } = await authClient.from('shelves').select('id,name,is_public').order('created_at', { ascending: false })
  if (shelfError) throw shelfError
  if (!shelves?.length) return []
  const { data: items, error: itemsError } = await authClient.from('shelf_items')
    .select('shelf_id,position,works(' + workSelection + ')')
    .in('shelf_id', shelves.map((shelf) => shelf.id))
    .order('position', { ascending: true })
  if (itemsError) throw itemsError
  const shelfItems = (items ?? []) as unknown as Array<{ shelf_id: string; works: CatalogWorkRow | CatalogWorkRow[] | null }>
  return shelves.map((shelf) => ({
    id: shelf.id,
    name: shelf.name,
    is_public: shelf.is_public,
    works: shelfItems.filter((item) => item.shelf_id === shelf.id).flatMap((item) => {
      const work = Array.isArray(item.works) ? item.works[0] : item.works
      return work ? [mapCatalogWork(work)] : []
    }),
  }))
}

export async function fetchPublicReaderShelf(shelfId: string): Promise<ReaderShelf | null> {
  if (!authClient) return null
  const { data: shelf, error: shelfError } = await authClient.from('shelves').select('id,name,is_public').eq('id', shelfId).eq('is_public', true).eq('is_demo', false).maybeSingle()
  if (shelfError) throw shelfError
  if (!shelf) return null
  const { data: items, error: itemsError } = await authClient.from('shelf_items')
    .select('position,works(' + workSelection + ')').eq('shelf_id', shelfId).eq('is_demo', false).order('position', { ascending: true })
  if (itemsError) throw itemsError
  const rows = (items ?? []) as unknown as Array<{ works: CatalogWorkRow | CatalogWorkRow[] | null }>
  return { id: shelf.id, name: shelf.name, is_public: true, works: rows.flatMap((item) => {
    const work = Array.isArray(item.works) ? item.works[0] : item.works
    return work ? [mapCatalogWork(work)] : []
  }) }
}

export async function fetchReaderPublicProfile(handle: string): Promise<ReaderPublicProfile | null> {
  if (!authClient) return null
  const cleanHandle = handle.trim().toLowerCase()
  const { data: profile, error } = await authClient.from('reader_public_profiles')
    .select('user_id,handle,display_name,biography').eq('handle', cleanHandle).eq('is_public', true).maybeSingle()
  if (error) throw error
  if (!profile) return null
  const { data: shelves, error: shelvesError } = await authClient.from('shelves')
    .select('id').eq('user_id', profile.user_id).eq('is_public', true).eq('is_demo', false).order('created_at', { ascending: false }).limit(20)
  if (shelvesError) throw shelvesError
  const publicShelves = await Promise.all((shelves ?? []).map((shelf) => fetchPublicReaderShelf(shelf.id)))
  return { handle: profile.handle, display_name: profile.display_name, biography: profile.biography, shelves: publicShelves.filter((shelf): shelf is ReaderShelf => Boolean(shelf)) }
}

export async function saveReaderPublicProfile(userId: string, profile: { handle: string; display_name: string; biography: string; is_public: boolean }) {
  if (!authClient) throw new Error('Le profil lecteur public nécessite Supabase.')
  const value = { user_id: userId, handle: profile.handle.trim().toLowerCase(), display_name: profile.display_name.trim(), biography: profile.biography.trim(), is_public: profile.is_public, updated_at: new Date().toISOString() }
  if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(value.handle) || value.display_name.length < 1 || value.display_name.length > 80 || value.biography.length > 280) throw new Error('Vérifiez l’identifiant, le nom affiché et la biographie.')
  const { error } = await authClient.from('reader_public_profiles').upsert(value, { onConflict: 'user_id' })
  if (error) throw error
}

export async function setReaderShelfPublic(shelfId: string, isPublic: boolean) {
  if (!authClient) throw new Error('Le partage des étagères nécessite Supabase.')
  const { error } = await authClient.from('shelves').update({ is_public: isPublic, updated_at: new Date().toISOString() }).eq('id', shelfId)
  if (error) throw error
}

export async function createReaderShelf(userId: string, name: string) {
  if (!authClient) throw new Error('Les étagères nécessitent Supabase.')
  const cleanName = name.trim()
  if (cleanName.length < 1 || cleanName.length > 80) throw new Error('Le nom doit contenir de 1 à 80 caractères.')
  const { error } = await authClient.from('shelves').insert({ user_id: userId, name: cleanName })
  if (error) throw error
}

export async function addWorkToShelf(shelfId: string, workId: string) {
  if (!authClient) throw new Error('Les étagères nécessitent Supabase.')
  const { error } = await authClient.from('shelf_items').insert({ shelf_id: shelfId, work_id: workId })
  if (error) throw error
}

export async function removeWorkFromShelf(shelfId: string, workId: string) {
  if (!authClient) throw new Error('Les étagères nécessitent Supabase.')
  const { error } = await authClient.from('shelf_items').delete().eq('shelf_id', shelfId).eq('work_id', workId)
  if (error) throw error
}

export async function saveReadingProgress(userId: string, workId: string, chapterId: string | null, pageNumber: number, progressPercent: number) {
  if (!authClient) throw new Error('La reprise de lecture nécessite Supabase.')
  const { error } = await authClient.from('reading_progress').upsert({
    user_id: userId,
    work_id: workId,
    chapter_id: chapterId,
    page_number: Math.max(1, Math.floor(pageNumber)),
    progress_percent: Math.max(0, Math.min(100, Math.round(progressPercent * 100) / 100)),
    is_demo: false,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,work_id' })
  if (error) throw error
}

export async function setCreatorFollow(userId: string, creatorName: string, following: boolean) {
  if (!authClient) throw new Error('Le suivi des créateurs nécessite Supabase.')
  const { data: creator, error: creatorError } = await authClient
    .from('creators')
    .select('id')
    .eq('display_name', creatorName)
    .eq('status', 'published')
    .maybeSingle()
  if (creatorError || !creator) throw creatorError ?? new Error('Créateur introuvable.')
  if (following) {
    const { error } = await authClient.from('creator_follows').insert({ user_id: userId, creator_id: creator.id })
    if (error) throw error
  } else {
    const { error } = await authClient.from('creator_follows').delete().eq('user_id', userId).eq('creator_id', creator.id)
    if (error) throw error
  }
}

export async function isFollowingCreator(userId: string, creatorName: string) {
  if (!authClient) return false
  const { data: creator, error: creatorError } = await authClient
    .from('creators')
    .select('id')
    .eq('display_name', creatorName)
    .eq('status', 'published')
    .maybeSingle()
  if (creatorError) throw creatorError
  if (!creator) return false
  const { data, error } = await authClient.from('creator_follows').select('creator_id').eq('user_id', userId).eq('creator_id', creator.id).maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export async function isFavorite(userId: string, workId: string) {
  if (!authClient) return false
  const { data, error } = await authClient.from('favorites').select('work_id').eq('user_id', userId).eq('work_id', workId).maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export async function setFavorite(userId: string, workId: string, favorite: boolean) {
  if (!authClient) throw new Error('Les favoris nécessitent Supabase.')
  if (favorite) {
    const { error } = await authClient.from('favorites').insert({ user_id: userId, work_id: workId })
    if (error) throw error
  } else {
    const { error } = await authClient.from('favorites').delete().eq('user_id', userId).eq('work_id', workId)
    if (error) throw error
  }
}

export type WorkComment = { id: string; body: string; created_at: string }

export async function fetchWorkComments(workId: string): Promise<WorkComment[]> {
  if (!authClient) return []
  const { data, error } = await authClient.from('comments').select('id, body, created_at').eq('work_id', workId).eq('status', 'visible').order('created_at', { ascending: true }).limit(50)
  if (error) throw error
  return data ?? []
}

export async function addWorkComment(userId: string, workId: string, body: string) {
  if (!authClient) throw new Error('Les commentaires nécessitent Supabase.')
  const cleanBody = body.trim()
  if (!cleanBody || cleanBody.length > 4000) throw new Error('Le commentaire doit contenir de 1 à 4000 caractères.')
  const { error } = await authClient.from('comments').insert({ user_id: userId, work_id: workId, body: cleanBody })
  if (error) throw error
}

export type WorkReview = { id: string; rating: number; body: string; created_at: string }
export type ContentReport = { id: string; reporter_id: string; work_id: string | null; comment_id: string | null; reason: 'copyright' | 'safety' | 'spam' | 'other'; details: string; status: 'open' | 'reviewing' | 'resolved' | 'dismissed'; created_at: string }

export async function submitContentReport(input: { userId: string; workId?: string; commentId?: string; reason: ContentReport['reason']; details: string }) {
  if (!authClient) throw new Error('Les signalements nécessitent Supabase.')
  const details = input.details.trim()
  if (details.length > 4000 || (!input.workId && !input.commentId)) throw new Error('Le signalement est invalide.')
  const { error } = await authClient.from('reports').insert({
    reporter_id: input.userId,
    work_id: input.workId ?? null,
    comment_id: input.commentId ?? null,
    reason: input.reason,
    details,
    status: 'open',
    is_demo: false,
  })
  if (error) throw error
}

export async function fetchAdminReports(): Promise<ContentReport[]> {
  if (!authClient) throw new Error('L’administration nécessite Supabase.')
  const { data, error } = await authClient.from('reports')
    .select('id,reporter_id,work_id,comment_id,reason,details,status,created_at')
    .in('status', ['open', 'reviewing']).order('created_at', { ascending: true }).limit(100)
  if (error) throw error
  return (data ?? []) as ContentReport[]
}

export async function updateAdminReportStatus(reportId: string, status: ContentReport['status']) {
  if (!authClient) throw new Error('L’administration nécessite Supabase.')
  const { error } = await authClient.from('reports').update({ status, resolved_at: ['resolved', 'dismissed'].includes(status) ? new Date().toISOString() : null }).eq('id', reportId)
  if (error) throw error
}

export async function moderateContent(target: { workId?: string; commentId?: string }, action: 'hide' | 'archive' | 'restore') {
  if (!authClient) throw new Error('La modération nécessite Supabase.')
  if (target.commentId) {
    const status = action === 'hide' ? 'hidden' : 'visible'
    const { error } = await authClient.from('comments').update({ status }).eq('id', target.commentId)
    if (error) throw error
  } else if (target.workId) {
    const status = action === 'archive' ? 'archived' : 'published'
    const { error } = await authClient.from('works').update({ status }).eq('id', target.workId)
    if (error) throw error
  } else throw new Error('Contenu introuvable.')
}

export async function fetchWorkReviews(workId: string): Promise<WorkReview[]> {
  if (!authClient) return []
  const { data, error } = await authClient.from('reviews').select('id,rating,body,created_at')
    .eq('work_id', workId).eq('status', 'visible').order('created_at', { ascending: false }).limit(50)
  if (error) throw error
  return (data ?? []) as WorkReview[]
}

export async function fetchMyWorkReview(userId: string, workId: string): Promise<WorkReview | null> {
  if (!authClient) return null
  const { data, error } = await authClient.from('reviews').select('id,rating,body,created_at')
    .eq('work_id', workId).eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data as WorkReview | null
}

export async function saveWorkReview(userId: string, workId: string, rating: number, body: string, existingId?: string) {
  if (!authClient) throw new Error('Les avis nécessitent Supabase.')
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.trim().length > 4000) {
    throw new Error('Vérifiez la note et la longueur de votre avis.')
  }
  const values = { rating, body: body.trim() }
  const result = existingId
    ? await authClient.from('reviews').update(values).eq('id', existingId).eq('user_id', userId)
    : await authClient.from('reviews').insert({ ...values, user_id: userId, work_id: workId, is_demo: false })
  if (result.error) throw result.error
}
