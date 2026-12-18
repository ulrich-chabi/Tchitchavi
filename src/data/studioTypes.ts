import { COVER_PRESETS, type PricingModel, type SubscriptionCadence, type Work } from './demoWorks'
import { formatWorkPrice } from './i18n'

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
  status: 'draft' | 'published'
  isFree: boolean
  authorNote: string
  plates: StudioPlate[]
  updatedAt: number
}

export type StudioWorkStatus = 'draft' | 'pending_review' | 'published' | 'rejected'

export type SubscriberPricePolicy = 'notice-30d' | 'grandfather-existing' | 'immediate-drop'

export type PriceRevision = {
  id: string
  changedAt: number
  previousModel: PricingModel
  previousPrice: number
  previousCadence?: SubscriptionCadence
  nextModel: PricingModel
  nextPrice: number
  nextCadence?: SubscriptionCadence
  reason: string
  subscriberPolicy?: SubscriberPricePolicy
}

export type StudioProject = {
  id: string
  slug?: string
  creatorId?: string
  title: string
  creator: string
  genre: string
  pricingModel: PricingModel
  price: number
  subscriptionCadence: SubscriptionCadence
  subscriberPricePolicy?: SubscriberPricePolicy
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

export type CadenceOption = {
  id: SubscriptionCadence
  label: string
  shortLabel: string
  suggestedEur: number
}

export const SUBSCRIPTION_CADENCE_OPTIONS: CadenceOption[] = [
  {
    id: 'unlimited',
    label: 'Accès illimité (tous les chapitres publiés)',
    shortLabel: 'Accès illimité',
    suggestedEur: 2.99,
  },
  {
    id: 'daily-1',
    label: '1 chapitre débloqué par jour',
    shortLabel: '1 chapitre / jour',
    suggestedEur: 2.49,
  },
  {
    id: 'weekly-3',
    label: '3 chapitres par semaine',
    shortLabel: '3 chapitres / semaine',
    suggestedEur: 1.99,
  },
  {
    id: 'weekly-1',
    label: '1 chapitre par semaine',
    shortLabel: '1 chapitre / semaine',
    suggestedEur: 1.49,
  },
]

export type PriceValidationResult = {
  valid: boolean
  reason?: string
}

export function getCadenceLabel(cadence?: SubscriptionCadence): string {
  return SUBSCRIPTION_CADENCE_OPTIONS.find((r) => r.id === cadence)?.shortLabel ?? 'Accès illimité'
}

export function getSubscriberPolicyLabel(policy?: SubscriberPricePolicy): string {
  if (policy === 'grandfather-existing') {
    return 'Ancien tarif maintenu pour les abonnés déjà inscrits (nouveau tarif pour les nouveaux lecteurs)'
  }
  if (policy === 'immediate-drop') {
    return 'Baisse appliquée immédiatement aux nouveaux lecteurs et au prochain renouvellement'
  }
  return 'Préavis de 30 jours envoyé aux abonnés actuels avant application au renouvellement'
}

export function formatPricingSummary(
  pricingModel: PricingModel,
  price: number,
  cadence?: SubscriptionCadence,
): string {
  if (pricingModel === 'free' || price <= 0) return 'Gratuit'
  if (pricingModel === 'subscription') {
    return `${formatWorkPrice(price)} / mois · ${getCadenceLabel(cadence)}`
  }
  return `${formatWorkPrice(price)} · Achat définitif`
}

/**
 * Tarification 100 % libre : aucun plafond imposé au créateur.
 * Seule vérification technique : un tarif payant doit être strictement positif (>= 0,01 €).
 */
export function validateCreatorPricing(pricingModel: PricingModel, price: number): PriceValidationResult {
  if (pricingModel === 'free') {
    return { valid: true }
  }
  const rounded = Math.round(price * 100) / 100
  if (!Number.isFinite(rounded) || rounded < 0.01) {
    return {
      valid: false,
      reason: 'Indiquez un tarif supérieur à 0 € (ou sélectionnez le mode Gratuit).',
    }
  }
  return { valid: true }
}

export const DEFAULT_STUDIO_PROJECTS: StudioProject[] = [
  {
    id: 'studio-sample-phare',
    title: 'Les Chroniques du Phare',
    creator: 'Votre Studio',
    genre: 'Aventure',
    pricingModel: 'subscription',
    price: 2.49,
    subscriptionCadence: 'daily-1',
    subscriberPricePolicy: 'notice-30d',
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
        title: 'Ouverture — La marée d’or',
        status: 'published',
        isFree: true,
        authorNote: 'Premier chapitre d’aperçu gratuit pour poser l’atmosphère et les personnages.',
        plates: [
          { id: 'pl-1', src: '/artworks/page-niani-01.jpg', name: '01-ouverture.jpg', origin: 'preset' },
          { id: 'pl-2', src: '/artworks/cover-sable.jpg', name: '02-lagune.jpg', origin: 'preset' },
          { id: 'pl-3', src: '/artworks/cover-nuages.jpg', name: '03-horizon.jpg', origin: 'preset' },
        ],
        updatedAt: 1797520000000,
      },
      {
        id: 'ch-sample-2',
        title: 'La tour des courants',
        status: 'draft',
        isFree: false,
        authorNote: 'Brouillon en cours — prêt à recevoir vos images ou un PDF découpé automatiquement.',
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
  const finalPrice = project.pricingModel === 'free' ? 0 : Math.max(0, Math.round(project.price * 100) / 100)

  return {
    id: project.id,
    title: project.title.trim() || 'Sans titre',
    creator: project.creator.trim() || 'Créateur Afrocomics',
    country: '',
    genre: project.genre,
    format: 'Série',
    language: 'Français',
    price: finalPrice,
    pricingModel: project.pricingModel,
    subscriptionCadence: project.pricingModel === 'subscription' ? project.subscriptionCadence : undefined,
    chapters: Math.max(1, effectiveChapters.length),
    pages: Math.max(1, totalPlates),
    description: project.summary.trim() || 'Une nouvelle œuvre publiée depuis l’Espace Créateur Afrocomics.',
    longDescription:
      project.summary.trim() || 'Œuvre créée et organisée depuis l’Espace Créateur Afrocomics.',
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
      title: ch.title.trim() || 'Chapitre sans titre',
      isFree: ch.isFree,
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
