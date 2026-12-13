import { authClient } from './auth'
import type { CreatorWorkSummary } from './creator'
import type { Work } from '../data/demoWorks'

export type AutomaticTranslation = {
  id: string; work_id: string; chapter_id: string | null; source_language: 'fr' | 'en'; target_language: 'fr' | 'en';
  content: { segments: string[] }; created_at: string; works: { title: string } | null
}

function requireClient() {
  if (!authClient) throw new Error('Les fonctions d’assistance nécessitent Supabase.')
  return authClient
}

export async function runCreatorAssistant(body: Record<string, unknown>) {
  const { data, error } = await requireClient().functions.invoke('ai-assistant', { body })
  if (error) throw error
  return data as Record<string, unknown>
}

export async function getSimilarWorks(workId: string, consent: boolean): Promise<{ works: Work[]; example: boolean }> {
  const { data, error } = await requireClient().functions.invoke('ai-assistant', { body: { mode: 'recommendations', work_id: workId, consent } })
  if (error || !data || !Array.isArray(data.works)) throw error ?? new Error('Recommandations indisponibles.')
  return { works: data.works as Work[], example: data.example === true }
}

export async function fetchAutomaticTranslations(works: CreatorWorkSummary[]): Promise<AutomaticTranslation[]> {
  if (!works.length) return []
  const { data, error } = await requireClient().from('translations')
    .select('id,work_id,chapter_id,source_language,target_language,content,created_at,works(title)')
    .in('work_id', works.map((work) => work.id)).eq('status', 'automatic').eq('is_demo', false)
    .order('created_at', { ascending: false }).limit(10)
  if (error) throw error
  return (data ?? []) as unknown as AutomaticTranslation[]
}
