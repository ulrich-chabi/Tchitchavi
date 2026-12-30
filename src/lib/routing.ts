import type { MouseEvent } from 'react'
import type { TrustTopic } from '../components/TrustCenter'
import type { Work } from '../data/catalogTypes'

export type BackTarget = {
  href: string
  label: string
  originName: string
  onBack: () => void
}

export function replaceCurrentQuery(params: URLSearchParams) {
  const qs = params.toString()
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.replaceState(window.history.state, '', nextUrl)
  }
}

export const CREATORS_PATH = '/createurs'
export const ACCOUNT_PATH = '/compte'
export const ADMIN_PATH = '/admin'
export const STUDIO_HOME_PATH = '/devenir-createur'
export const STUDIO_RULES_PATH = '/devenir-createur/regles'

export const trustPaths: Record<TrustTopic, string> = {
  legal: '/mentions-legales',
  terms: '/conditions',
  refunds: '/remboursements',
  privacy: '/confidentialite',
  cookies: '/cookies',
  content: '/regles-contenu',
  copyright: '/droits-auteur',
  creator: '/guide-createurs',
}

export const trustTopicByPath = Object.fromEntries(
  Object.entries(trustPaths).map(([topic, path]) => [path, topic as TrustTopic]),
) as Record<string, TrustTopic>

export function slugify(value: string): string {
  return (
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'oeuvre'
  )
}

export function workPath(work: Pick<Work, 'id' | 'title' | 'slug'>): string {
  const canonicalSlug = work.slug?.trim() || slugify(work.title)
  return `/oeuvre/${encodeURIComponent(canonicalSlug)}/${encodeURIComponent(work.id)}`
}

export function chapterSalesPath(work: Pick<Work, 'id' | 'title' | 'slug'>, chapterNumber: number): string {
  return `${workPath(work)}/chapitre/${Math.max(1, Math.round(chapterNumber))}`
}

export function chapterShareUrl(work: Pick<Work, 'id' | 'title' | 'slug'>, chapterNumber: number): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}${chapterSalesPath(work, chapterNumber)}`
}

export function readerPath(workId: string, chapterNumber?: number): string {
  const base = `/lire/${encodeURIComponent(workId)}`
  const num = chapterNumber ? Math.max(1, Math.round(chapterNumber)) : 1
  return num > 1 ? `${base}?ch=${num}` : base
}

export function creatorPath(name: string): string {
  return `/?createur=${encodeURIComponent(name)}`
}

export function studioWorkPath(workId: string): string {
  return `${STUDIO_HOME_PATH}/oeuvre/${encodeURIComponent(workId)}`
}

export function studioWorkChaptersPath(workId: string): string {
  return `${STUDIO_HOME_PATH}/oeuvre/${encodeURIComponent(workId)}/chapitres`
}

export function studioChapterEditorPath(workId: string, chapterId: string): string {
  return `${STUDIO_HOME_PATH}/oeuvre/${encodeURIComponent(workId)}/chapitres/${encodeURIComponent(chapterId)}`
}

export function followInternalLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate()
}

export function genreClass(genre: string): string {
  const key = genre.toLowerCase()
  if (key.includes('action')) return 'genre-pill genre-pill--action'
  if (key.includes('science')) return 'genre-pill genre-pill--scifi'
  if (key.includes('fantasy')) return 'genre-pill genre-pill--fantasy'
  if (key.includes('aventure')) return 'genre-pill genre-pill--aventure'
  if (key.includes('humour')) return 'genre-pill genre-pill--humour'
  if (key.includes('romance')) return 'genre-pill genre-pill--romance'
  return 'genre-pill genre-pill--default'
}
