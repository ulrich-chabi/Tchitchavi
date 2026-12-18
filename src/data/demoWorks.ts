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

export type PricingModel = 'free' | 'purchase' | 'subscription'
export type SubscriptionCadence = 'unlimited' | 'daily-1' | 'weekly-3' | 'weekly-1'

export type CustomChapterData = {
  id: string
  chapterNumber?: number
  title: string
  isFree: boolean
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
  price: number // EUR float (0 for free, one-time EUR or monthly EUR for subscription)
  pricingModel?: PricingModel
  subscriptionCadence?: SubscriptionCadence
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
// Includes Free titles (0) and Paid titles with shared price tiers to test alphabetical tie-breaking.
export const demoWorks: Work[] = [
  {
    id: 'demo-work-01',
    title: 'Les Jardins de Niani',
    creator: 'Nafi Sarr',
    country: 'Sénégal',
    genre: 'Science-fiction',
    format: 'Série',
    language: 'Français',
    price: 2.99,
    chapters: 12,
    pages: 64,
    description: 'Dans une métropole balayée par les vents rouges, Aya découvre que les jardins suspendus gardent une mémoire vivante.',
    longDescription: 'Aya découvre que les jardins suspendus bioluminescents de sa ville conservent la mémoire de ceux qui y ont vécu. Quand des drones menacent le grand baobab céleste, elle doit réveiller la voix des racines.',
    descriptionEn: 'In a red-wind metropolis, Aya discovers that the hanging sky-gardens hold a living memory.',
    longDescriptionEn: 'Aya discovers that her city’s bioluminescent hanging gardens hold the living memories of everyone who ever lived there. When corporate drones threaten the grand sky-baobab, she must awaken the voice of the roots.',
    art: 'coral',
    mark: '✳',
    coverImage: '/artworks/cover-niani.jpg',
    accentHex: '#FF5336',
    status: 'ongoing',
    is_demo: true,
    popularityRank: 1,
    featured: true,
    reader_effect: 'fade',
    pricingModel: 'subscription',
    subscriptionCadence: 'daily-1',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-02',
    title: 'Le Tambour des étoiles',
    creator: 'Kofi Armah',
    country: 'Ghana',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français · English',
    price: 3.99,
    chapters: 14,
    pages: 96,
    description: 'Un jeune artisan frappe un tambour ancien qui embrase la nuit de constellations vivantes.',
    longDescription: 'Quand un tambour ancien resurgit dans l’atelier de Kweku, la nuit s’embrase de constellations dorées. Chaque rythme ouvre un passage vers un royaume céleste oublié.',
    descriptionEn: 'A young artisan strikes an ancient talking drum that ignites the night with living constellations.',
    longDescriptionEn: 'When an ancient drum resurfaces in Kweku’s workshop, the night ignites with luminous golden constellations. Every rhythm opens a gateway toward a forgotten celestial kingdom.',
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
    title: 'Sable et lumière',
    creator: 'Amara Diop',
    country: 'Bénin',
    genre: 'Aventure',
    format: 'Récit complet',
    language: 'Français',
    price: 0,
    chapters: 1,
    pages: 54,
    description: 'Sur les eaux dorées de la lagune, deux sœurs suivent une carte lumineuse cachée dans un vieux portrait.',
    longDescription: 'Awa et Fanta pensent connaître chaque chenal et chaque maison sur pilotis de leur lagune. Une carte mystérieuse les entraîne pourtant dans une chasse au trésor qui révèle le secret de leur grand-mère.',
    descriptionEn: 'Across golden lagoon waters, two sisters follow a glowing map hidden inside an old portrait.',
    longDescriptionEn: 'Awa and Fanta thought they knew every waterway and stilt house on their lagoon. An unexpected glowing map leads them on a sunlit adventure uncovering their grandmother’s long-kept secret.',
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
    title: 'La Gardienne du marché',
    creator: 'Zuri Nwosu',
    country: 'Nigeria',
    genre: 'Action',
    format: 'Série',
    language: 'English · Français',
    price: 4.99,
    chapters: 10,
    pages: 82,
    description: 'À la tombée de la nuit, une étudiante protège les allées du marché grâce à ses gantelets d’énergie.',
    longDescription: 'Chaque soir, Ada bondit au-dessus des allées illuminées pour repousser des créatures d’ombre invisibles aux passants. Le jour où son pouvoir attire des chasseurs rivaux, elle doit choisir son camp.',
    descriptionEn: 'After nightfall, a student protects the glowing street market with kinetic energy gauntlets.',
    longDescriptionEn: 'Every night, Ada leaps across neon-lit market aisles to fend off shadow beasts invisible to passersby. When her power attracts rival hunters, she must decide who deserves to learn her secret.',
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
    title: 'Kora contre l’orage',
    creator: 'Nafi Sarr',
    country: 'Sénégal',
    genre: 'Action',
    format: 'Série',
    language: 'Français',
    price: 2.99,
    chapters: 16,
    pages: 72,
    description: 'Kora façonne les sons et la foudre en boucliers géométriques au-dessus des falaises.',
    longDescription: 'Chaque fréquence dessine une arme de lumière autour de Kora. Lorsqu’une tempête colossale menace d’engloutir la côte, elle devient le seul rempart de sa ville.',
    descriptionEn: 'Kora shapes soundwaves and lightning into geometric shields above the coastal cliffs.',
    longDescriptionEn: 'Every frequency weaves a luminous weapon around Kora. When a colossal violet storm threatens to swallow the coastal city, she becomes its only line of defense.',
    art: 'storm',
    mark: 'ϟ',
    coverImage: '/artworks/cover-kora.jpg',
    accentHex: '#38BDF8',
    status: 'new',
    is_demo: true,
    popularityRank: 5,
    featured: true,
    reader_effect: 'slide',
    pricingModel: 'subscription',
    subscriptionCadence: 'unlimited',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-06',
    title: 'Le Palais des reflets',
    creator: 'Sira Diallo',
    country: 'Bénin',
    genre: 'Fantasy',
    format: 'Récit complet',
    language: 'Français',
    price: 3.99,
    chapters: 1,
    pages: 68,
    description: 'Dans une galerie de miroirs anciens, chaque reflet ouvre sur un autre destin.',
    longDescription: 'En franchissant les portes scellées du vieux palais, Nènè découvre des miroirs de bronze ouvrant sur des mondes parallèles. Un seul chemin ramène chez elle — mais lequel mérite d’exister ?',
    descriptionEn: 'Inside an ancient hall of mirrors, every reflection opens onto another destiny.',
    longDescriptionEn: 'Stepping behind the sealed doors of the old palace, Nènè discovers bronze mirrors opening onto parallel realms. Only one path leads home—yet which world deserves to become real?',
    art: 'silver',
    mark: '◇',
    coverImage: '/artworks/cover-palais.jpg',
    accentHex: '#E5533D',
    status: 'new',
    is_demo: true,
    popularityRank: 6,
    featured: false,
    reader_effect: 'none',
    pricingModel: 'purchase',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-07',
    title: 'Après le dernier train',
    creator: 'Tunde Okafor',
    country: 'Nigeria',
    genre: 'Science-fiction',
    format: 'Série',
    language: 'English',
    price: 4.99,
    chapters: 7,
    pages: 58,
    description: 'Dans une mégapole suspendue sous la pluie néon, un train fantôme traverse les nuages sans conducteur.',
    longDescription: 'Sola monte à bord du dernier maglev de minuit pour retrouver son frère disparu. Chaque station dévoile un étage interdit de la métropole et un indice explosif.',
    descriptionEn: 'In a rain-slicked suspended megacity, a driverless maglev train races through the midnight clouds.',
    longDescriptionEn: 'Sola boards the last midnight train to track down his missing brother. Each station reveals a hidden tier of the neon metropolis and an explosive clue.',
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
    title: 'Le Carnaval des ombres',
    creator: 'Aïcha Kaboré',
    country: 'Burkina Faso',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français',
    price: 4.99,
    chapters: 9,
    pages: 76,
    description: 'Pendant la nuit des lanternes, les masques du carnaval libèrent des esprits d’encre et d’or.',
    longDescription: 'Kadi remarque que son ombre ne lui obéit plus. Lanterne au poing, elle plonge au cœur d’une fête féerique où chaque masque dissimule une créature prête à négocier son nom.',
    descriptionEn: 'During the night of lanterns, ceremonial carnival masks awaken spirits of ink and molten gold.',
    longDescriptionEn: 'Kadi notices her shadow no longer obeys her steps. Lantern in hand, she plunges into a nocturnal festival where every mask conceals a living creature ready to bargain for her name.',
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
    title: 'Gombo Galaxy',
    creator: 'Zuri Nwosu',
    country: 'Nigeria',
    genre: 'Humour',
    format: 'Série',
    language: 'English',
    price: 0,
    chapters: 18,
    pages: 52,
    description: 'Une cheffe intrépide sert une cuisine cosmique explosive aux voyageurs de toute la galaxie.',
    longDescription: 'À bord de sa cantine orbitale, Bisi enflamme son wok pour impressionner les gourmets de toute la galaxie. L’arrivée d’un critique intergalactique redouté transforme son service en chaos hilarant.',
    descriptionEn: 'A fearless orbital diner chef serves explosive cosmic cuisine to travelers across the galaxy.',
    longDescriptionEn: 'Aboard her neon space kitchen, Bisi fires up her wok to wow intergalactic diners. The sudden arrival of a feared cosmic food critic turns dinner service into hilarious chaos.',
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
    title: 'L’Atelier des nuages',
    creator: 'Idrissa Traoré',
    country: 'Niger',
    genre: 'Fantasy',
    format: 'Série',
    language: 'Français',
    price: 2.49,
    chapters: 11,
    pages: 66,
    description: 'Au sommet des falaises dorées, un apprenti tisserand apprend à filer de vrais nuages de pluie.',
    longDescription: 'Dans une vallée assoiffée, Issa intègre l’atelier céleste de la dernière tisseuse de nuages. Il découvre bientôt que chaque fil doré exige un souvenir en échange.',
    descriptionEn: 'Atop sunlit cliffs, a young weaver apprentice learns to spin living rainclouds.',
    longDescriptionEn: 'In a thirsty valley, Issa apprentices under the last cloud weaver. He soon discovers that every glowing thread spun into the sky asks for a precious memory in return.',
    art: 'sky',
    mark: '☁',
    coverImage: '/artworks/cover-nuages.jpg',
    accentHex: '#60A5FA',
    status: 'completed',
    is_demo: true,
    popularityRank: 10,
    featured: false,
    reader_effect: 'fade',
    pricingModel: 'subscription',
    subscriptionCadence: 'weekly-3',
    verifiedByWebLabel: true,
  },
  {
    id: 'demo-work-11',
    title: 'L’été des lucioles',
    creator: 'Lina Mensah',
    country: 'Côte d’Ivoire',
    genre: 'Romance',
    format: 'Série',
    language: 'Français · English',
    price: 3.49,
    chapters: 8,
    pages: 56,
    description: 'Deux anciens amis d’enfance se retrouvent au crépuscule près d’un terrain de basket illuminé.',
    longDescription: 'De retour au quartier après des années d’absence, Aya retrouve Yao sous une pluie de lucioles dorées. Il a oublié leur promesse d’enfance, mais jamais son éclat de rire.',
    descriptionEn: 'Two childhood friends reunite at twilight beside a glowing neighborhood basketball court.',
    longDescriptionEn: 'Returning home after years away, Aya meets Yao beneath a drift of golden fireflies. He forgot their childhood promise—yet he still recognizes her laugh instantly.',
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
