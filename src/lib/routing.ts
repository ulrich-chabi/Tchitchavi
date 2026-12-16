import type { MouseEvent } from 'react'
import type { TrustTopic } from '../components/TrustCenter'
import type { Work } from '../data/demoWorks'

export const trustPaths: Record<TrustTopic, string> = {
  terms: '/conditions',
  refunds: '/remboursements',
  privacy: '/confidentialite',
  cookies: '/cookies',
  content: '/regles-contenu',
  copyright: '/droits-auteur',
  creator: '/createurs',
}

export const trustTopicByPath = Object.fromEntries(
  Object.entries(trustPaths).map(([topic, path]) => [path, topic as TrustTopic]),
) as Record<string, TrustTopic>

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'oeuvre'
}

export function workPath(work: Pick<Work, 'id' | 'title'>): string {
  return `/oeuvre/${slugify(work.title)}/${encodeURIComponent(work.id)}`
}

export function creatorPath(name: string): string {
  return `/?createur=${encodeURIComponent(name)}`
}

export function followInternalLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate()
}

export function formatClass(format: string): string {
  const key = format.toLowerCase()
  if (key.includes('manga')) return 'format-pill format-pill--manga'
  if (key.includes('webtoon')) return 'format-pill format-pill--webtoon'
  if (key.includes('bd')) return 'format-pill format-pill--bd'
  return 'format-pill format-pill--comics'
}
