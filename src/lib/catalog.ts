import { createClient } from '@supabase/supabase-js'
import { demoWorks, type Work } from '../data/demoWorks'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const supabase = supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null

export type PreviewPage = { page_number: number; signed_url: string }
export type PreviewAccess = 'preview' | 'purchased' | 'pass'
export type WorkChapter = { id: string; chapter_number: number; title: string; is_free_preview: boolean }
export type CatalogBundle = { id: string; title: string; description: string; price: number; currency: string; creator: string; works: Work[] }
export const usesSupabase = supabase !== null

let fallbackDeviceId = ''
function readerDeviceId(): string {
  const key = 'tchitchavi.reader-device.v1'
  try {
    const stored = window.localStorage.getItem(key)
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) return stored
  } catch { /* Use a tab-scoped identifier when persistent storage is unavailable. */ }
  if (fallbackDeviceId) return fallbackDeviceId
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  fallbackDeviceId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  try { window.localStorage.setItem(key, fallbackDeviceId) } catch { /* Keep the identifier in memory for this tab. */ }
  return fallbackDeviceId
}

export async function fetchWorks(): Promise<Work[]> {
  if (!supabase) return demoWorks
  const [{ data, error }, { data: popularWorks, error: popularityError }] = await Promise.all([
    supabase
      .from('works')
      .select('id,title,creator_name,country,genre,format,language,price,chapter_count,page_count,description,long_description,cover_style,cover_mark,is_demo,pass_eligible,preorder_enabled,status,is_homepage_featured,reader_effect')
      .or('status.eq.published,and(status.eq.draft,preorder_enabled.eq.true)')
      .order('published_at', { ascending: false }),
    supabase.rpc('get_public_work_popularity'),
  ])
  if (error) throw error
  if (popularityError) throw popularityError
  const popularityRanks = new Map<string, number>(
    ((popularWorks ?? []) as Array<{ work_id: string }>).map(({ work_id }, index) => [work_id, index]),
  )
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
    popularityRank: popularityRanks.get(item.id) ?? Number.MAX_SAFE_INTEGER,
    pass_eligible: item.pass_eligible,
    preorder_open: item.status === 'draft' && item.preorder_enabled,
    featured: item.is_homepage_featured,
    reader_effect: item.reader_effect,
  }))
}

export async function fetchPublicBundles(): Promise<CatalogBundle[]> {
  if (!supabase) return []
  const { data: bundles, error } = await supabase.from('bundles')
    .select('id,title,description,price,currency').eq('status', 'published').eq('is_demo', false).order('published_at', { ascending: false })
  if (error) throw error
  if (!bundles?.length) return []
  const { data: items, error: itemError } = await supabase.from('bundle_items').select('bundle_id,work_id').in('bundle_id', bundles.map((bundle) => bundle.id))
  if (itemError) throw itemError
  const ids = Array.from(new Set((items ?? []).map((item) => item.work_id)))
  if (!ids.length) return []
  const { data: works, error: workError } = await supabase.from('works')
    .select('id,title,creator_name,country,genre,format,language,price,chapter_count,page_count,description,long_description,cover_style,cover_mark,is_demo,pass_eligible,status,is_homepage_featured')
    .in('id', ids).eq('status', 'published').eq('is_demo', false)
  if (workError) throw workError
  const mapped = (works ?? []).map((item) => ({
    id: item.id, title: item.title, creator: item.creator_name, country: item.country, genre: item.genre,
    format: item.format, language: item.language, price: item.price, chapters: item.chapter_count,
    pages: item.page_count, description: item.description, longDescription: item.long_description,
    art: item.cover_style, mark: item.cover_mark, is_demo: item.is_demo, pass_eligible: item.pass_eligible, featured: item.is_homepage_featured,
  })) as Work[]
  return bundles.flatMap((bundle) => {
    const bundleWorks = (items ?? []).filter((item) => item.bundle_id === bundle.id)
      .flatMap((item) => mapped.filter((work) => work.id === item.work_id))
    if (bundleWorks.length < 2) return []
    return [{ id: bundle.id, title: bundle.title, description: bundle.description, price: bundle.price,
      currency: bundle.currency, creator: bundleWorks[0].creator, works: bundleWorks }]
  })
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

export async function fetchPreviewPages(workId: string, chapterId?: string, options: { offlineDownload?: boolean } = {}): Promise<{ pages: PreviewPage[]; access: PreviewAccess; watermark_id: string | null; chapter_id: string | null; chapter_number: number | null; chapter_title: string | null } | null> {
  if (!supabase) return null
  const { data, error } = await supabase.functions.invoke('get-preview-pages', {
    body: { work_id: workId, device_id: readerDeviceId(), ...(chapterId ? { chapter_id: chapterId } : {}), ...(options.offlineDownload ? { offline_download: true } : {}) },
  })
  if (error) {
    if ('context' in error && error.context instanceof Response) {
      try {
        const body = await error.context.clone().json() as { error?: unknown }
        if (typeof body.error === 'string') throw new Error(body.error)
      } catch (bodyError) {
        if (bodyError instanceof Error && !(bodyError instanceof SyntaxError)) throw bodyError
      }
    }
    throw error
  }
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
