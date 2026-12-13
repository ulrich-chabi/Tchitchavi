import { createClient } from '@supabase/supabase-js'
import { demoWorks, type Work } from '../data/demoWorks'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const supabase = supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null

export type PreviewPage = { page_number: number; signed_url: string }
export type PreviewAccess = 'preview' | 'purchased' | 'pass'
export type WorkChapter = { id: string; chapter_number: number; title: string; is_free_preview: boolean }
export const usesSupabase = supabase !== null

export async function fetchWorks(): Promise<Work[]> {
  if (!supabase) return demoWorks
  const { data, error } = await supabase
    .from('works')
    .select('id,title,creator_name,country,genre,format,language,price,chapter_count,page_count,description,long_description,cover_style,cover_mark,is_demo,pass_eligible')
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
    pass_eligible: item.pass_eligible,
  }))
}

export async function fetchWorkChapters(workId: string): Promise<WorkChapter[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('work_chapters')
    .select('id,chapter_number,title,is_free_preview')
    .eq('work_id', workId).eq('status', 'published').order('chapter_number', { ascending: true })
  if (error) throw error
  return (data ?? []) as WorkChapter[]
}

export async function fetchValidatedTranslation(workId: string, chapterId: string, targetLanguage: 'fr' | 'en'): Promise<string[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('translations')
    .select('content').eq('work_id', workId).eq('chapter_id', chapterId)
    .eq('target_language', targetLanguage).eq('status', 'validated').eq('is_demo', false)
    .order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  const segments = data?.content && typeof data.content === 'object' && 'segments' in data.content
    ? (data.content as { segments?: unknown }).segments : null
  return Array.isArray(segments) ? segments.filter((segment): segment is string => typeof segment === 'string') : []
}

export async function fetchPreviewPages(workId: string, chapterId?: string): Promise<{ pages: PreviewPage[]; access: PreviewAccess; watermark_id: string | null; chapter_id: string | null; chapter_number: number | null; chapter_title: string | null } | null> {
  if (!supabase) return null
  const { data, error } = await supabase.functions.invoke('get-preview-pages', {
    body: { work_id: workId, ...(chapterId ? { chapter_id: chapterId } : {}) },
  })
  if (error) throw error
  if (!data || !Array.isArray(data.pages) || !['preview', 'purchased', 'pass'].includes(data.access)) throw new Error('Réponse de lecture invalide.')
  return {
    pages: data.pages as PreviewPage[],
    access: data.access as PreviewAccess,
    watermark_id: typeof data.watermark_id === 'string' ? data.watermark_id : null,
    chapter_id: typeof data.chapter_id === 'string' ? data.chapter_id : null,
    chapter_number: typeof data.chapter_number === 'number' ? data.chapter_number : null,
    chapter_title: typeof data.chapter_title === 'string' ? data.chapter_title : null,
  }
}
