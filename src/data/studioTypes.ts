import { COVER_PRESETS, type PricingModel, type SubscriptionCadence, type Work } from './demoWorks'

export type StudioPlate = {
  id: string
  src: string
  name: string
  origin: 'upload' | 'pdf' | 'preset'
  fromDoubleSpread?: boolean
  maybeBlank?: boolean
}

export type StudioChapter = {
  id: string
  title: string
  status: 'draft' | 'published'
  isFree: boolean
  authorNote: string
  plates: StudioPlate[]
  updatedAt: number
}

export type StudioProject = {
  id: string
  title: string
  creator: string
  genre: string
  pricingModel: PricingModel
  price: number
  subscriptionCadence: SubscriptionCadence
  summary: string
  coverImage: string
  accentHex: string
  status: 'draft' | 'published'
  chapters: StudioChapter[]
  updatedAt: number
}

export type CadenceRule = {
  id: SubscriptionCadence
  label: string
  shortLabel: string
  minEur: number
  maxEur: number
  recommendedEur: number
}

export const SUBSCRIPTION_CADENCE_RULES: CadenceRule[] = [
  {
    id: 'unlimited',
    label: 'Accès illimité (tous les chapitres publiés)',
    shortLabel: 'Accès illimité',
    minEur: 0.99,
    maxEur: 4.99,
    recommendedEur: 2.99,
  },
  {
    id: 'daily-1',
    label: '1 chapitre débloqué par jour',
    shortLabel: '1 chapitre / jour',
    minEur: 0.99,
    maxEur: 3.99,
    recommendedEur: 2.49,
  },
  {
    id: 'weekly-3',
    label: '3 chapitres par semaine',
    shortLabel: '3 chapitres / semaine',
    minEur: 0.99,
    maxEur: 2.99,
    recommendedEur: 1.99,
  },
  {
    id: 'weekly-1',
    label: '1 chapitre par semaine',
    shortLabel: '1 chapitre / semaine',
    minEur: 0.99,
    maxEur: 1.99,
    recommendedEur: 1.49,
  },
]

export const PURCHASE_PRICE_BOUNDS = { minEur: 0.99, maxEur: 9.99 } as const

export type PriceValidationResult = {
  valid: boolean
  reason?: string
  maxAllowed?: number
}

export function getCadenceLabel(cadence?: SubscriptionCadence): string {
  return SUBSCRIPTION_CADENCE_RULES.find((r) => r.id === cadence)?.shortLabel ?? 'Accès illimité'
}

export function validateCreatorPricing(
  pricingModel: PricingModel,
  price: number,
  cadence: SubscriptionCadence,
): PriceValidationResult {
  if (pricingModel === 'free') {
    return { valid: true }
  }

  const rounded = Math.round(price * 100) / 100

  if (pricingModel === 'purchase') {
    if (rounded < PURCHASE_PRICE_BOUNDS.minEur) {
      return {
        valid: false,
        reason: `Le tarif minimum d’un achat définitif est de ${PURCHASE_PRICE_BOUNDS.minEur.toFixed(2).replace('.', ',')} € (ou choisissez le mode Gratuit).`,
        maxAllowed: PURCHASE_PRICE_BOUNDS.maxEur,
      }
    }
    if (rounded > PURCHASE_PRICE_BOUNDS.maxEur) {
      return {
        valid: false,
        reason: `Tarif refusé par les standards Web Label : un achat définitif ne peut pas dépasser ${PURCHASE_PRICE_BOUNDS.maxEur.toFixed(2).replace('.', ',')} € afin de rester accessible aux lecteurs.`,
        maxAllowed: PURCHASE_PRICE_BOUNDS.maxEur,
      }
    }
    return { valid: true, maxAllowed: PURCHASE_PRICE_BOUNDS.maxEur }
  }

  const rule = SUBSCRIPTION_CADENCE_RULES.find((r) => r.id === cadence) ?? SUBSCRIPTION_CADENCE_RULES[0]
  if (rounded < rule.minEur) {
    return {
      valid: false,
      reason: `Le tarif minimum d’un abonnement est de ${rule.minEur.toFixed(2).replace('.', ',')} € / mois.`,
      maxAllowed: rule.maxEur,
    }
  }
  if (rounded > rule.maxEur) {
    return {
      valid: false,
      reason: `Tarif hors standards Afrocomics : pour « ${rule.shortLabel} », le plafond autorisé par Web Label est de ${rule.maxEur.toFixed(2).replace('.', ',')} € / mois. Baissez le tarif ou offrez un rythme d’accès plus généreux.`,
      maxAllowed: rule.maxEur,
    }
  }
  return { valid: true, maxAllowed: rule.maxEur }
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
    description: project.summary.trim() || 'Une nouvelle œuvre publiée depuis le Studio Créateur Afrocomics.',
    longDescription:
      project.summary.trim() || 'Œuvre créée et organisée depuis le Studio Créateur Afrocomics (prototype N1).',
    art: 'coral',
    mark: '✦',
    coverImage: project.coverImage || COVER_PRESETS[0].src,
    accentHex: project.accentHex || '#FF5336',
    status: 'new',
    is_demo: true,
    popularityRank: 0,
    featured: true,
    reader_effect: 'fade',
    verifiedByWebLabel: true,
    customChapters: effectiveChapters.map((ch) => ({
      id: ch.id,
      title: ch.title.trim() || 'Chapitre sans titre',
      isFree: ch.isFree,
      plates: ch.plates.map((p) => p.src),
    })),
  }
}
