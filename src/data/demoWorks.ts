import type { Currency } from './i18n'

export type Creator = {
  id: string
  name: string
  country: string
  city: string
  bio: string
  bioEn?: string
  accentHex: string
  avatarArt: string
  is_demo: boolean
}

export type PricingModel = 'free' | 'purchase'

export type CustomChapterData = {
  id: string
  chapterNumber: number
  title: string
  summary?: string
  isFree: boolean
  priceAmount: number // whole XOF or minor cents for EUR/USD
  priceCurrency: Currency
  freePreviewPages: number
  plateCount?: number
  plates: string[]
}

export type Work = {
  id: string
  slug?: string
  creatorId?: string
  title: string
  creator: string
  country: string
  genre: string
  format: string
  language: string
  price: number // Normalized XOF integer of lowest paid chapter (0 if all chapters free) — used for sorting/filtering
  startingPriceAmount?: number // Stored minor amount in startingPriceCurrency
  startingPriceCurrency?: Currency
  hasMultiplePrices?: boolean
  pricingModel?: PricingModel
  chapters: number
  pages: number
  description: string
  longDescription: string
  descriptionEn?: string
  longDescriptionEn?: string
  art: string
  mark: string
  coverImage?: string
  accentHex?: string
  status?: 'ongoing' | 'completed' | 'new'
  is_demo: boolean
  popularityRank?: number
  pass_eligible?: boolean
  preorder_open?: boolean
  featured?: boolean
  reader_effect?: 'none' | 'fade' | 'slide'
  verifiedByWebLabel?: boolean
  customChapters?: CustomChapterData[]
}

export type ReaderPlate = {
  pageNumber: number
  imageSrc: string
  cropPosition?: string
  isMultiPanel?: boolean
}

export const demoCreators: Creator[] = [
  {
    id: 'creator-01',
    name: 'Nafi Sarr',
    country: 'Sénégal',
    city: 'Dakar',
    bio: 'Basée à Dakar, elle imagine des récits de science-fiction solaire et d’action rythmés par l’architecture côtière.',
    bioEn: 'Based in Dakar, she crafts solar sci-fi and high-energy action stories shaped by coastal architecture.',
    accentHex: '#FF5336',
    avatarArt: '/artworks/cover-niani.jpg',
    is_demo: true,
  },
  {
    id: 'creator-02',
    name: 'Kofi Armah',
    country: 'Ghana',
    city: 'Accra',
    bio: 'Illustrateur à Accra passionné de mythes célestes, de combats chorégraphiés et de grandes fresques fantastiques.',
    bioEn: 'Accra-based illustrator devoted to celestial myths, choreographed action and sweeping fantasy sagas.',
    accentHex: '#F5B82E',
    avatarArt: '/artworks/cover-tambour.jpg',
    is_demo: true,
  },
  {
    id: 'creator-03',
    name: 'Amara Diop',
    country: 'Bénin',
    city: 'Cotonou',
    bio: 'Autrice installée à Cotonou, spécialisée dans les récits d’aventure lumineux inspirés des lagunes et voyages.',
    bioEn: 'Cotonou-based author crafting sunlit adventure tales inspired by lagoons and coastal journeys.',
    accentHex: '#25C4A4',
    avatarArt: '/artworks/cover-sable.jpg',
    is_demo: true,
  },
  {
    id: 'creator-04',
    name: 'Zuri Nwosu',
    country: 'Nigeria',
    city: 'Lagos',
    bio: 'Dessinatrice à Lagos oscillant entre récits d’action nocturnes ultra-dynamiques et comédies spatiales décalées.',
    bioEn: 'Lagos artist alternating between dynamic nocturnal action stories and offbeat cosmic comedies.',
    accentHex: '#1ED2A0',
    avatarArt: '/artworks/cover-gardienne.jpg',
    is_demo: true,
  },
  {
    id: 'creator-05',
    name: 'Aïcha Kaboré',
    country: 'Burkina Faso',
    city: 'Ouagadougou',
    bio: 'Depuis Ouagadougou, elle explore le fantastique nocturne, les jeux d’ombres et les contes contemporains.',
    bioEn: 'From Ouagadougou, she explores nocturnal fantasy, shadow-play and contemporary folklore.',
    accentHex: '#B56BFF',
    avatarArt: '/artworks/cover-carnaval.jpg',
    is_demo: true,
  },
  {
    id: 'creator-06',
    name: 'Sira Diallo',
    country: 'Bénin',
    city: 'Porto-Novo',
    bio: 'Basée à Porto-Novo, elle tisse des récits fantastiques riches en architecture ancienne et mondes parallèles.',
    bioEn: 'Based in Porto-Novo, she weaves fantasy stories filled with ancient architecture and parallel worlds.',
    accentHex: '#E5533D',
    avatarArt: '/artworks/cover-palais.jpg',
    is_demo: true,
  },
  {
    id: 'creator-07',
    name: 'Tunde Okafor',
    country: 'Nigeria',
    city: 'Lagos',
    bio: 'Scénariste et dessinateur de science-fiction urbaine, passionné de mégapoles futuristes et d’enquêtes nocturnes.',
    bioEn: 'Urban sci-fi writer and artist drawn to futuristic megacities and midnight mysteries.',
    accentHex: '#38BDF8',
    avatarArt: '/artworks/cover-train.jpg',
    is_demo: true,
  },
  {
    id: 'creator-08',
    name: 'Idrissa Traoré',
    country: 'Niger',
    city: 'Niamey',
    bio: 'Créateur installé à Niamey, amoureux des grands horizons du Sahel et des aventures poétiques.',
    bioEn: 'Niamey-based creator inspired by sweeping Sahel horizons and poetic adventures.',
    accentHex: '#60A5FA',
    avatarArt: '/artworks/cover-nuages.jpg',
    is_demo: true,
  },
  {
    id: 'creator-09',
    name: 'Lina Mensah',
    country: 'Côte d’Ivoire',
    city: 'Abidjan',
    bio: 'À Abidjan, elle dessine des romances sensibles au crépuscule et des récits d’amitié urbaine.',
    bioEn: 'In Abidjan, she draws heartfelt twilight romances and contemporary stories of friendship.',
    accentHex: '#F472B6',
    avatarArt: '/artworks/cover-lucioles.jpg',
    is_demo: true,
  },
]

// 100% illustrated catalogue — every single work has bespoke high-res artwork.
// Chapter-by-chapter XOF fallback pricing matching the live N2 Supabase seed.
export const demoWorks: Work[] = [
  {
    id: 'demo-work-01',
    slug: 'les-jardins-de-niani',
    title: 'Les Jardins de Niani',
    creator: 'Nafi Sarr',
    country: 'Sénégal',
    genre: 'Science-fiction',
    format: 'Série',
    language: 'Français',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Dans une métropole balayée par les vents rouges, Aya découvre que les jardins suspendus gardent une mémoire vivante.',
    longDescription: 'Aya découvre que les jardins suspendus bioluminescents de sa ville conservent la mémoire de ceux qui y ont vécu. Quand des drones menacent le grand baobab céleste, elle doit réveiller la voix des racines.',
    art: 'coral',
    mark: '✳',
    coverImage: '/artworks/cover-niani.jpg',
    accentHex: '#FF5336',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 1,
    featured: true,
    reader_effect: 'fade',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-02',
    slug: 'le-tambour-des-etoiles',
    title: 'Le Tambour des étoiles',
    creator: 'Kofi Armah',
    country: 'Ghana',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français · English',
    price: 1700,
    startingPriceAmount: 1700,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Un jeune artisan frappe un tambour ancien qui embrase la nuit de constellations vivantes.',
    longDescription: 'Quand un tambour ancien resurgit dans l’atelier de Kweku, la nuit s’embrase de constellations dorées. Chaque rythme ouvre un passage vers un royaume céleste oublié.',
    art: 'indigo',
    mark: '◉',
    coverImage: '/artworks/cover-tambour.jpg',
    accentHex: '#F5B82E',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 2,
    featured: true,
    reader_effect: 'slide',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-03',
    slug: 'sable-et-lumiere',
    title: 'Sable et lumière',
    creator: 'Amara Diop',
    country: 'Bénin',
    genre: 'Aventure',
    format: 'Récit complet',
    language: 'Français',
    price: 0,
    startingPriceAmount: 0,
    startingPriceCurrency: 'XOF',
    chapters: 1,
    pages: 3,
    description: 'Sur les eaux dorées de la lagune, deux sœurs suivent une carte lumineuse cachée dans un vieux portrait.',
    longDescription: 'Awa et Fanta pensent connaître chaque chenal et chaque maison sur pilotis de leur lagune. Une carte mystérieuse les entraîne pourtant dans une chasse au trésor qui révèle le secret de leur grand-mère.',
    art: 'sand',
    mark: '◇',
    coverImage: '/artworks/cover-sable.jpg',
    accentHex: '#25C4A4',
    status: 'completed',
    is_demo: true,
    popularityRank: 3,
    featured: true,
    reader_effect: 'none',
    pricingModel: 'free',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-04',
    slug: 'la-gardienne-du-marche',
    title: 'La Gardienne du marché',
    creator: 'Zuri Nwosu',
    country: 'Nigeria',
    genre: 'Action',
    format: 'Série',
    language: 'English · Français',
    price: 1000,
    startingPriceAmount: 1000,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'À la tombée de la nuit, une étudiante protège les allées du marché grâce à ses gantelets d’énergie.',
    longDescription: 'Chaque soir, Ada bondit au-dessus des allées illuminées pour repousser des créatures d’ombre invisibles aux passants. Le jour où son pouvoir attire des chasseurs rivaux, elle doit choisir son camp.',
    art: 'green',
    mark: '✹',
    coverImage: '/artworks/cover-gardienne.jpg',
    accentHex: '#1ED2A0',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 4,
    featured: true,
    reader_effect: 'fade',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-05',
    slug: 'kora-contre-l-orage',
    title: 'Kora contre l’orage',
    creator: 'Nafi Sarr',
    country: 'Sénégal',
    genre: 'Action',
    format: 'Série',
    language: 'Français',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Kora façonne les sons et la foudre en boucliers géométriques au-dessus des falaises.',
    longDescription: 'Chaque fréquence dessine une arme de lumière autour de Kora. Lorsqu’une tempête colossale menace d’engloutir la côte, elle devient le seul rempart de sa ville.',
    art: 'storm',
    mark: 'ϟ',
    coverImage: '/artworks/cover-kora.jpg',
    accentHex: '#38BDF8',
    status: 'new',
    is_demo: true,
    popularityRank: 5,
    featured: true,
    reader_effect: 'slide',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-06',
    slug: 'le-palais-des-reflets',
    title: 'Le Palais des reflets',
    creator: 'Sira Diallo',
    country: 'Bénin',
    genre: 'Fantasy',
    format: 'Récit complet',
    language: 'Français',
    price: 0,
    startingPriceAmount: 0,
    startingPriceCurrency: 'XOF',
    chapters: 1,
    pages: 3,
    description: 'Dans une galerie de miroirs anciens, chaque reflet ouvre sur un autre destin.',
    longDescription: 'En franchissant les portes scellées du vieux palais, Nènè découvre des miroirs de bronze ouvrant sur des mondes parallèles. Un seul chemin ramène chez elle — mais lequel mérite d’exister ?',
    art: 'silver',
    mark: '◇',
    coverImage: '/artworks/cover-palais.jpg',
    accentHex: '#E5533D',
    status: 'new',
    is_demo: true,
    popularityRank: 6,
    featured: false,
    reader_effect: 'none',
    pricingModel: 'free',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-07',
    slug: 'apres-le-dernier-train',
    title: 'Après le dernier train',
    creator: 'Tunde Okafor',
    country: 'Nigeria',
    genre: 'Science-fiction',
    format: 'Série',
    language: 'English',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Dans une mégapole suspendue sous la pluie néon, un train fantôme traverse les nuages sans conducteur.',
    longDescription: 'Sola monte à bord du dernier maglev de minuit pour retrouver son frère disparu. Chaque station dévoile un étage interdit de la métropole et un indice explosif.',
    art: 'blue',
    mark: '↟',
    coverImage: '/artworks/cover-train.jpg',
    accentHex: '#38BDF8',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 7,
    featured: false,
    reader_effect: 'fade',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-08',
    slug: 'le-carnaval-des-ombres',
    title: 'Le Carnaval des ombres',
    creator: 'Aïcha Kaboré',
    country: 'Burkina Faso',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Pendant la nuit des lanternes, les masques du carnaval libèrent des esprits d’encre et d’or.',
    longDescription: 'Kadi remarque que son ombre ne lui obéit plus. Lanterne au poing, elle plonge au cœur d’une fête féerique où chaque masque dissimule une créature prête à négocier son nom.',
    art: 'plum',
    mark: '◈',
    coverImage: '/artworks/cover-carnaval.jpg',
    accentHex: '#B56BFF',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 8,
    featured: false,
    reader_effect: 'slide',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-09',
    slug: 'gombo-galaxy',
    title: 'Gombo Galaxy',
    creator: 'Zuri Nwosu',
    country: 'Nigeria',
    genre: 'Humour',
    format: 'Série',
    language: 'English',
    price: 0,
    startingPriceAmount: 0,
    startingPriceCurrency: 'XOF',
    chapters: 3,
    pages: 9,
    description: 'Une cheffe intrépide sert une cuisine cosmique explosive aux voyageurs de toute la galaxie.',
    longDescription: 'À bord de sa cantine orbitale, Bisi enflamme son wok pour impressionner les gourmets de toute la galaxie. L’arrivée d’un critique intergalactique redouté transforme son service en chaos hilarant.',
    art: 'lime',
    mark: '✳',
    coverImage: '/artworks/cover-gombo.jpg',
    accentHex: '#F5B82E',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 9,
    featured: false,
    reader_effect: 'none',
    pricingModel: 'free',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-10',
    slug: 'l-atelier-des-nuages',
    title: 'L’Atelier des nuages',
    creator: 'Idrissa Traoré',
    country: 'Niger',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Au sommet des falaises dorées, un apprenti tisserand apprend à filer de vrais nuages de pluie.',
    longDescription: 'Dans une vallée assoiffée, Issa intègre l’atelier céleste de la dernière tisseuse de nuages. Il découvre bientôt que chaque fil doré exige un souvenir en échange.',
    art: 'sky',
    mark: '☁',
    coverImage: '/artworks/cover-nuages.jpg',
    accentHex: '#60A5FA',
    status: 'completed',
    is_demo: true,
    popularityRank: 10,
    featured: false,
    reader_effect: 'fade',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-11',
    slug: 'l-ete-des-lucioles',
    title: 'L’été des lucioles',
    creator: 'Lina Mensah',
    country: 'Côte d’Ivoire',
    genre: 'Romance',
    format: 'Série',
    language: 'Français · English',
    price: 1500,
    startingPriceAmount: 1500,
    startingPriceCurrency: 'XOF',
    hasMultiplePrices: true,
    chapters: 3,
    pages: 9,
    description: 'Deux anciens amis d’enfance se retrouvent au crépuscule près d’un terrain de basket illuminé.',
    longDescription: 'De retour au quartier après des années d’absence, Aya retrouve Yao sous une pluie de lucioles dorées. Il a oublié leur promesse d’enfance, mais jamais son éclat de rire.',
    art: 'pink',
    mark: '♡',
    coverImage: '/artworks/cover-lucioles.jpg',
    accentHex: '#F472B6',
    status: 'new',
    is_demo: true,
    popularityRank: 11,
    featured: false,
    reader_effect: 'slide',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
]

export const HERO_SPOTLIGHT_IDS = [
  'demo-work-01',
  'demo-work-02',
  'demo-work-03',
  'demo-work-04',
  'demo-work-05',
]

export const COVER_PRESETS = [
  { id: 'niani', labelFr: 'Science-fiction solaire', labelEn: 'Solar Sci-Fi', src: '/artworks/cover-niani.jpg', accent: '#FF5336' },
  { id: 'tambour', labelFr: 'Fantasy céleste', labelEn: 'Celestial Fantasy', src: '/artworks/cover-tambour.jpg', accent: '#F5B82E' },
  { id: 'sable', labelFr: 'Aventure lumineuse', labelEn: 'Sunlit Adventure', src: '/artworks/cover-sable.jpg', accent: '#25C4A4' },
  { id: 'gardienne', labelFr: 'Action nocturne', labelEn: 'Nocturnal Action', src: '/artworks/cover-gardienne.jpg', accent: '#1ED2A0' },
  { id: 'kora', labelFr: 'Tempête & foudre', labelEn: 'Storm Action', src: '/artworks/cover-kora.jpg', accent: '#38BDF8' },
  { id: 'palais', labelFr: 'Palais mystique', labelEn: 'Mystic Palace', src: '/artworks/cover-palais.jpg', accent: '#E5533D' },
]

// Pure image plates — zero text overlays or artificial captions below images.
export function getReaderPlatesForWork(work: Work, chapterIndex = 0): ReaderPlate[] {
  if (work.customChapters && work.customChapters.length > 0) {
    const ch = work.customChapters[chapterIndex] ?? work.customChapters[0]
    if (ch && ch.plates.length > 0) {
      return ch.plates.map((src, idx) => ({
        pageNumber: idx + 1,
        imageSrc: src,
      }))
    }
  }

  if (work.id === 'demo-work-01') {
    return [
      { pageNumber: 1, imageSrc: '/artworks/page-niani-01.jpg', isMultiPanel: true },
      { pageNumber: 2, imageSrc: '/artworks/cover-niani.jpg' },
      { pageNumber: 3, imageSrc: '/artworks/cover-kora.jpg' },
      { pageNumber: 4, imageSrc: '/artworks/cover-train.jpg' },
    ]
  }

  const img = work.coverImage ?? '/artworks/cover-niani.jpg'
  return [
    { pageNumber: 1, imageSrc: img },
    { pageNumber: 2, imageSrc: '/artworks/page-niani-01.jpg', isMultiPanel: true },
    { pageNumber: 3, imageSrc: img },
  ]
}
