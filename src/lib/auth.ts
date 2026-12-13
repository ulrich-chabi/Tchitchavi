import { createClient, type User } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const authClient = supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null

export type AuthResult = { user: User | null; needsEmailConfirmation: boolean }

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

export async function signOut() {
  if (!authClient) return
  const { error } = await authClient.auth.signOut()
  if (error) throw error
}

export type LibraryWork = { id: string; title: string; creator_name: string; added_at: string }

export async function fetchLibrary(): Promise<LibraryWork[]> {
  if (!authClient) return []
  const { data, error } = await authClient
    .from('library_entries')
    .select('work_id, added_at, works(id, title, creator_name)')
    .order('added_at', { ascending: false })
  if (error) throw error
  return (data ?? []).flatMap((entry) => {
    const work = Array.isArray(entry.works) ? entry.works[0] : entry.works
    if (!work) return []
    return [{ id: work.id, title: work.title, creator_name: work.creator_name, added_at: entry.added_at }]
  })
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
