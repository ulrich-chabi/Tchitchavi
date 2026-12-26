import { COVER_PRESETS, type Work } from './demoWorks'
import { amountToXof, formatChapterPrice, type Currency } from './i18n'

export type StudioPlate = {
  id: string
  src: string
  storagePath?: string
  name: string
  origin: 'upload' | 'pdf' | 'preset'
  fromDoubleSpread?: boolean
  maybeBlank?: boolean
}

export type StudioChapter = {
  id: string
  chapterNumber?: number
  title: string
  summary: string
  status: 'draft' | 'published'
  isFree: boolean
  priceAmount: number // whole XOF or minor cents for EUR/USD
  priceCurrency: Currency
  freePreviewPages: number // 0 (page de vente pure) ou 2 (aperçu gratuit 2 planches)
  authorNote: string
  plates: StudioPlate[]
  updatedAt: number
}

export type StudioWorkStatus = 'draft' | 'pending_review' | 'published' | 'rejected'

export type PriceRevision = {
  id: string
  chapterId?: string | null
  changedAt: number
  previousAmount: number
  previousCurrency: Currency
  nextAmount: number
  nextCurrency: Currency
  reason: string
}

export type StudioProject = {
  id: string
  slug?: string
  creatorId?: string
  title: string
  creator: string
  genre: string
  priceHistory?: PriceRevision[]
  summary: string
  coverImage: string
  accentHex: string
  status: StudioWorkStatus
  firstApprovedAt?: string | null
  reviewNote?: string
  chapters: StudioChapter[]
  updatedAt: number
}

export type PriceValidationResult = {
  valid: boolean
  reason?: string
}

/**
 * Tarification 100 % libre par chapitre : aucun plafond imposé au créateur.
 */
export function validateChapterPricing(
  isFree: boolean,
  priceAmount: number,
  currency: Currency,
): PriceValidationResult {
  if (isFree) return { valid: true }
  if (!Number.isFinite(priceAmount) || priceAmount <= 0) {
    return {
      valid: false,
      reason:
        currency === 'XOF'
          ? 'Indiquez un prix supérieur à 0 F CFA (ou choisissez le mode Gratuit).'
          : 'Indiquez un prix supérieur à 0 (ou choisissez le mode Gratuit).',
    }
  }
  return { valid: true }
}

export function formatWorkChaptersPriceSummary(chapters: Array<{ isFree: boolean; priceAmount: number; priceCurrency: Currency }>): string {
  const paid = chapters.filter((c) => !c.isFree && c.priceAmount > 0)
  if (paid.length === 0) return 'Gratuit'
  const sorted = [...paid].sort(
    (a, b) => amountToXof(a.priceAmount, a.priceCurrency) - amountToXof(b.priceAmount, b.priceCurrency),
  )
  const lowest = sorted[0]
  const highest = sorted[sorted.length - 1]
  const samePrice =
    amountToXof(lowest.priceAmount, lowest.priceCurrency) === amountToXof(highest.priceAmount, highest.priceCurrency)
  const label = formatChapterPrice(lowest.priceAmount, lowest.priceCurrency)
  return samePrice && paid.length === chapters.length ? `${label} / ch.` : `Dès ${label}`
}

export const DEFAULT_STUDIO_PROJECTS: StudioProject[] = [
  {
    id: 'studio-sample-phare',
    title: 'Les Chroniques du Phare',
    creator: 'Votre Studio',
    genre: 'Aventure',
    priceHistory: [],
    summary:
      'Une jeune cartographe découvre un phare oublié qui projette la carte d’îles invisibles à chaque marée haute.',
    coverImage: COVER_PRESETS[2].src,
    accentHex: COVER_PRESETS[2].accent,
    status: 'draft',
    updatedAt: 1797520000000,
    chapters: [
      {
        id: 'ch-sample-1',
        chapterNumber: 1,
        title: 'Ouverture — La marée d’or',
        summary: 'Premier chapitre d’appel gratuit pour découvrir l’univers du Phare.',
        status: 'published',
        isFree: true,
        priceAmount: 0,
        priceCurrency: 'XOF',
        freePreviewPages: 0,
        authorNote: 'Chapitre 1 gratuit pour attirer la communauté.',
        plates: [
          { id: 'pl-1', src: '/artworks/page-niani-01.jpg', name: '01-ouverture.jpg', origin: 'preset' },
          { id: 'pl-2', src: '/artworks/cover-sable.jpg', name: '02-lagune.jpg', origin: 'preset' },
          { id: 'pl-3', src: '/artworks/cover-nuages.jpg', name: '03-horizon.jpg', origin: 'preset' },
        ],
        updatedAt: 1797520000000,
      },
      {
        id: 'ch-sample-2',
        chapterNumber: 2,
        title: 'La tour des courants',
        summary: 'Suite directe : la carte s’allume et révèle un passage gardé secret.',
        status: 'draft',
        isFree: false,
        priceAmount: 1700,
        priceCurrency: 'XOF',
        freePreviewPages: 2,
        authorNote: 'Chapitre 2 payant à 1 700 F CFA avec aperçu gratuit de 2 planches.',
        plates: [
          { id: 'pl-4', src: '/artworks/cover-palais.jpg', name: '01-entree.jpg', origin: 'preset' },
        ],
        updatedAt: 1797520000000,
      },
    ],
  },
]

export function studioProjectToWork(project: StudioProject): Work {
  const publishedChapters = project.chapters.filter((ch) => ch.status === 'published')
  const effectiveChapters = publishedChapters.length > 0 ? publishedChapters : project.chapters
  const totalPlates = effectiveChapters.reduce((sum, ch) => sum + Math.max(ch.plates.length, 1), 0)

  const paidChapters = effectiveChapters.filter((ch) => !ch.isFree && ch.priceAmount > 0)
  const lowestPaid = [...paidChapters].sort(
    (a, b) => amountToXof(a.priceAmount, a.priceCurrency) - amountToXof(b.priceAmount, b.priceCurrency),
  )[0]
  const highestPaid = [...paidChapters].sort(
    (a, b) => amountToXof(b.priceAmount, b.priceCurrency) - amountToXof(a.priceAmount, a.priceCurrency),
  )[0]

  const minPriceXof = lowestPaid ? amountToXof(lowestPaid.priceAmount, lowestPaid.priceCurrency) : 0
  const maxPriceXof = highestPaid ? amountToXof(highestPaid.priceAmount, highestPaid.priceCurrency) : 0

  return {
    id: project.id,
    slug: project.slug,
    creatorId: project.creatorId,
    title: project.title.trim() || 'Sans titre',
    creator: project.creator.trim() || 'Créateur Afrocomics',
    country: '',
    genre: project.genre,
    format: 'Série',
    language: 'Français',
    price: minPriceXof,
    startingPriceAmount: lowestPaid?.priceAmount ?? 0,
    startingPriceCurrency: lowestPaid?.priceCurrency ?? 'XOF',
    hasMultiplePrices:
      paidChapters.length > 0 && (minPriceXof !== maxPriceXof || paidChapters.length < effectiveChapters.length),
    pricingModel: paidChapters.length > 0 ? 'purchase' : 'free',
    chapters: Math.max(1, effectiveChapters.length),
    pages: Math.max(1, totalPlates),
    description: project.summary.trim() || 'Une nouvelle série publiée depuis l’Espace Créateur Afrocomics.',
    longDescription:
      project.summary.trim() || 'Série créée et publiée chapitre par chapitre sur Afrocomics.',
    art: 'coral',
    mark: '✦',
    coverImage: project.coverImage || COVER_PRESETS[0].src,
    accentHex: project.accentHex || '#FF5336',
    status: 'new',
    is_demo: false,
    popularityRank: 0,
    featured: true,
    reader_effect: 'fade',
    verifiedByWebLabel: Boolean(project.firstApprovedAt),
    customChapters: effectiveChapters.map((ch, idx) => ({
      id: ch.id,
      chapterNumber: ch.chapterNumber ?? idx + 1,
      title: ch.title.trim() || `Chapitre ${idx + 1}`,
      summary: ch.summary,
      isFree: ch.isFree || ch.priceAmount <= 0,
      priceAmount: ch.isFree ? 0 : ch.priceAmount,
      priceCurrency: ch.priceCurrency ?? 'XOF',
      freePreviewPages: ch.isFree ? 0 : ch.freePreviewPages ?? 0,
      plateCount: ch.plates.length,
      plates: ch.plates.map((p) => p.src),
    })),
  }
}

export function studioStatusLabel(status: StudioWorkStatus): string {
  if (status === 'published') return 'Publiée · Vérifiée Web Label'
  if (status === 'pending_review') return 'En vérification Web Label'
  if (status === 'rejected') return 'Modifications demandées'
  return 'Brouillon privé'
}

export function studioStatusClass(status: StudioWorkStatus): string {
  if (status === 'published') return 'is-published'
  if (status === 'pending_review') return 'is-pending'
  if (status === 'rejected') return 'is-rejected'
  return 'is-draft'
}

/**
 * A chapter's public sales link is ONLY shareable when the series is live
 * (passed Web Label validation), the chapter itself is published, and it has at least 1 plate.
 */
export function isChapterReadyToSell(project: StudioProject, chapter: StudioChapter): boolean {
  return project.status === 'published' && chapter.status === 'published' && chapter.plates.length > 0
}

export function getChapterNotReadyReason(project: StudioProject, chapter: StudioChapter): string | null {
  if (chapter.plates.length === 0) {
    return 'Ajoutez au moins une planche (images ou PDF) dans ce chapitre pour activer sa page et son lien de vente.'
  }
  if (chapter.status !== 'published') {
    return 'Ce chapitre est encore en brouillon : passez son statut sur « Publié » pour activer son lien de vente partageable.'
  }
  if (project.status === 'pending_review') {
    return 'Votre série est en cours de 1re validation Web Label. Le lien de vente de ce chapitre s’activera automatiquement dès son approbation.'
  }
  if (project.status === 'rejected') {
    return 'Corrigez votre série selon le retour Web Label puis soumettez-la à nouveau pour activer son lien de vente.'
  }
  if (project.status !== 'published') {
    return 'Votre série est encore en brouillon : soumettez-la à Web Label (1re validation unique) pour activer les liens de vente partageables.'
  }
  return null
}
