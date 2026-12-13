import { createClient } from '@supabase/supabase-js'
import { demoWorks, type Work } from '../data/demoWorks'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const supabase = supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null

export type PreviewPage = { page_number: number; signed_url: string }
export type PreviewAccess = 'preview' | 'purchased'
export const usesSupabase = supabase !== null

export async function fetchWorks(): Promise<Work[]> {
  if (!supabase) return demoWorks
  const { data, error } = await supabase
    .from('works')
    .select('id,title,creator_name,country,genre,format,language,price,chapter_count,page_count,description,long_description,cover_style,cover_mark,is_demo')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    creator: item.creator_name,
    country: item.country,
    genre: item.genre,
    format: item.format,
    language: item.language,
    price: item.price,
    chapters: item.chapter_count,
    pages: item.page_count,
    description: item.description,
    longDescription: item.long_description,
    art: item.cover_style,
    mark: item.cover_mark,
    is_demo: item.is_demo,
  }))
}

export async function fetchPreviewPages(workId: string): Promise<{ pages: PreviewPage[]; access: PreviewAccess; watermark_id: string | null } | null> {
  if (!supabase) return null
  const { data, error } = await supabase.functions.invoke('get-preview-pages', {
    body: { work_id: workId },
  })
  if (error) throw error
  if (!data || !Array.isArray(data.pages) || !['preview', 'purchased'].includes(data.access)) throw new Error('Réponse de lecture invalide.')
  return { pages: data.pages as PreviewPage[], access: data.access as PreviewAccess, watermark_id: typeof data.watermark_id === 'string' ? data.watermark_id : null }
}
