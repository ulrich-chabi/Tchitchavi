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
