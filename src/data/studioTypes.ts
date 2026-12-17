import { COVER_PRESETS, type CreationMode, type Work } from './demoWorks'

export type StudioPlate = {
  id: string
  src: string
  name: string
  origin: 'upload' | 'ai-demo' | 'preset'
}

export type StudioChapter = {
  id: string
  title: string
  status: 'draft' | 'published'
  isFree: boolean
  authorNote: string
  plates: StudioPlate[]
  pdfAttachmentName?: string
  updatedAt: number
}

export type StudioProject = {
  id: string
  title: string
  creator: string
  genre: string
  price: number
  summary: string
  coverImage: string
  accentHex: string
  creationMode: CreationMode
  status: 'draft' | 'published'
  chapters: StudioChapter[]
  updatedAt: number
}

export type AiStylePreset = {
  id: string
  label: string
  desc: string
  samplePlates: string[]
  accent: string
}

export const AI_STYLE_PRESETS: AiStylePreset[] = [
  {
    id: 'cinematic-solar',
    label: 'Cinématique Solaire',
    desc: 'Contrastes chauds, architecture monumentale et cadrages grand écran.',
    samplePlates: ['/artworks/page-niani-01.jpg', '/artworks/cover-niani.jpg', '/artworks/cover-kora.jpg', '/artworks/cover-train.jpg'],
    accent: '#FF5336',
  },
  {
    id: 'celestial-ink',
    label: 'Encre & Or Céleste',
    desc: 'Atmosphère nocturne, jeux d’ombres et accents dorés pour la fantasy.',
    samplePlates: ['/artworks/cover-tambour.jpg', '/artworks/cover-carnaval.jpg', '/artworks/cover-palais.jpg', '/artworks/page-niani-01.jpg'],
    accent: '#F5B82E',
  },
  {
    id: 'sunlit-line',
    label: 'Ligne Claire Lumineuse',
    desc: 'Traits nets, couleurs éclatantes pour aventure, humour ou romance.',
    samplePlates: ['/artworks/cover-sable.jpg', '/artworks/cover-nuages.jpg', '/artworks/cover-lucioles.jpg', '/artworks/cover-gombo.jpg'],
    accent: '#25C4A4',
  },
  {
    id: 'neon-action',
    label: 'Action Nocturne Néon',
    desc: 'Découpage dynamique, effets d’énergie et rythme urbain soutenu.',
    samplePlates: ['/artworks/cover-gardienne.jpg', '/artworks/cover-train.jpg', '/artworks/cover-kora.jpg', '/artworks/page-niani-01.jpg'],
    accent: '#1ED2A0',
  },
]

export const DEFAULT_STUDIO_PROJECTS: StudioProject[] = [
  {
    id: 'studio-sample-phare',
    title: 'Les Chroniques du Phare',
    creator: 'Votre Studio',
    genre: 'Aventure',
    price: 2.99,
    summary:
      'Une jeune cartographe découvre un phare oublié qui projette la carte d’îles invisibles à chaque marée haute.',
    coverImage: COVER_PRESETS[2].src,
    accentHex: COVER_PRESETS[2].accent,
    creationMode: 'original',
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
        authorNote: 'Brouillon en cours — reste à ajouter les planches finales avant publication.',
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

  return {
    id: project.id,
    title: project.title.trim() || 'Sans titre',
    creator: project.creator.trim() || 'Créateur Afrocomics',
    country: '',
    genre: project.genre,
    format: 'Série',
    language: 'Français',
    price: Math.max(0, Math.round(project.price * 100) / 100),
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
    creationMode: project.creationMode,
    verifiedByWebLabel: true,
    customChapters: effectiveChapters.map((ch) => ({
      id: ch.id,
      title: ch.title.trim() || 'Chapitre sans titre',
      isFree: ch.isFree,
      plates: ch.plates.map((p) => p.src),
    })),
  }
}

export function buildAiDemoStoryboard(pitch: string, style: AiStylePreset, count: number) {
  const cleanPitch = pitch.trim() || 'Une héroïne affronte une tempête mystérieuse au-dessus d’une cité côtière.'
  const shots = [
    'Plan d’ensemble cinématique — installation du décor et de la lumière principale.',
    'Plan rapproché — entrée du personnage principal, tension narrative immédiate.',
    'Séquence rythmée en 3 cases — déclenchement de l’action et premier dialogue clé.',
    'Plan dramatique — révélation visuelle et cliffhanger vers la page suivante.',
    'Contre-plongée dynamique — confrontation et point de bascule émotionnel.',
    'Plan final suspendu — ouverture vers le chapitre suivant.',
  ]

  return Array.from({ length: count }, (_, idx) => ({
    index: idx + 1,
    direction: shots[idx % shots.length],
    caption: idx === 0 ? cleanPitch : `Suite directe de la scène ${idx} dans le style « ${style.label} ».`,
    imageSrc: style.samplePlates[idx % style.samplePlates.length],
  }))
}
