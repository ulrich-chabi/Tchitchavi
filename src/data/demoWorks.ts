export type Creator = {
  id: string
  name: string
  country: string
  bio: string
  bioEn: string
  accentHex: string
  avatarArt?: string
  is_demo: true
}

export type Work = {
  id: string
  title: string
  creator: string
  country: string
  genre: string
  format: string
  language: string
  price: number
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
  is_demo: true
  popularityRank?: number
  pass_eligible?: boolean
  preorder_open?: boolean
  featured?: boolean
  reader_effect?: 'none' | 'fade' | 'slide'
}

export type PreviewStoryPage = {
  pageNumber: number
  imageSrc?: string
  layout: 'full-page' | 'cinematic-top' | 'action-split' | 'cliffhanger'
  cropPosition?: string
  panelLabelFr: string
  panelLabelEn: string
  narrationFr: string
  narrationEn: string
  dialogueSpeaker?: string
  dialogueFr?: string
  dialogueEn?: string
}

export const demoCreators: Creator[] = [
  { id: 'creator-01', name: 'Nafi Sarr', country: 'Sénégal', bio: 'Des récits de science-fiction solaire et d’action au rythme de Dakar.', bioEn: 'Solar sci-fi and kinetic action stories set to the rhythm of Dakar.', accentHex: '#FF5336', avatarArt: '/artworks/cover-niani.jpg', is_demo: true },
  { id: 'creator-02', name: 'Kofi Armah', country: 'Ghana', bio: 'Mythes célestes, shōnen rythmés et grandes aventures.', bioEn: 'Celestial myths, rhythmic shōnen and sweeping adventures.', accentHex: '#F5B82E', avatarArt: '/artworks/cover-tambour.jpg', is_demo: true },
  { id: 'creator-03', name: 'Amara Diop', country: 'Bénin', bio: 'Des mondes où Cotonou, Ganvié et les lagunes prennent vie en couleurs.', bioEn: 'Worlds where Cotonou, Ganvié and the lagoons come alive in color.', accentHex: '#25C4A4', avatarArt: '/artworks/cover-sable.jpg', is_demo: true },
  { id: 'creator-04', name: 'Zuri Nwosu', country: 'Nigeria', bio: 'Comics d’action afro-futuristes et comédies cosmiques explosives.', bioEn: 'Afro-futurist action comics and explosive cosmic comedies.', accentHex: '#1ED2A0', avatarArt: '/artworks/cover-gardienne.jpg', is_demo: true },
  { id: 'creator-05', name: 'Aïcha Kaboré', country: 'Burkina Faso', bio: 'Fantastique nocturne, masques lumineux et mémoires urbaines.', bioEn: 'Nocturnal fantasy, glowing masks and urban memories.', accentHex: '#B56BFF', avatarArt: '/artworks/cover-carnaval.jpg', is_demo: true },
  { id: 'creator-06', name: 'Moussa Fall', country: 'Sénégal', bio: 'Webtoons drôles, tendres et ancrés dans le quotidien ouest-africain.', bioEn: 'Funny, heartfelt webtoons rooted in West African city life.', accentHex: '#FF8A3D', is_demo: true },
  { id: 'creator-07', name: 'Lina Mensah', country: 'Côte d’Ivoire', bio: 'Romances crépusculaires à Abidjan et récits d’action urbaine.', bioEn: 'Twilight romances in Abidjan and urban action stories.', accentHex: '#F472B6', avatarArt: '/artworks/cover-lucioles.jpg', is_demo: true },
  { id: 'creator-08', name: 'Tunde Okafor', country: 'Nigeria', bio: 'Cyberpunk africain et bandes dessinées de futur proche.', bioEn: 'African cyberpunk and near-future graphic novels.', accentHex: '#38BDF8', avatarArt: '/artworks/cover-train.jpg', is_demo: true },
  { id: 'creator-09', name: 'Mariam Koné', country: 'Mali', bio: 'Contes illustrés et récits mystérieux inspirés des veillées.', bioEn: 'Illustrated tales and mysterious stories inspired by evening folklore.', accentHex: '#E09F5A', is_demo: true },
  { id: 'creator-10', name: 'Esi Boateng', country: 'Ghana', bio: 'Comédies romantiques modernes et tranches de vie pétillantes.', bioEn: 'Modern romantic comedies and sparkling slice-of-life stories.', accentHex: '#FB7185', is_demo: true },
  { id: 'creator-11', name: 'Idrissa Traoré', country: 'Niger', bio: 'Fantasy lumineuse du Sahel et poésie des grands horizons.', bioEn: 'Luminous Sahel fantasy and poetic sweeping horizons.', accentHex: '#60A5FA', avatarArt: '/artworks/cover-nuages.jpg', is_demo: true },
  { id: 'creator-12', name: 'Sira Diallo', country: 'Bénin', bio: 'Univers fantastiques et aventures ancrées entre Porto-Novo et Abomey.', bioEn: 'Fantasy realms and adventures rooted between Porto-Novo and Abomey.', accentHex: '#E5533D', avatarArt: '/artworks/cover-palais.jpg', is_demo: true },
]

// 25 works: first 11 feature bespoke full-bleed anime/manga/BD/webtoon cover artworks.
const stories = [
  ['Les Jardins de Niani', 'Nafi Sarr', 'Sénégal', 'Science-fiction', 'Webtoon', 'Français', 1500, 12, 64, 'Dans un Néo-Dakar balayé par les vents rouges, Aya découvre que les jardins suspendus parlent.', 'Aya découvre que les jardins suspendus bioluminescents de sa ville conservent la mémoire de ceux qui y ont vécu. Quand des drones menacent le grand baobab céleste, elle doit réveiller la voix des racines.', 'coral', '✳', '/artworks/cover-niani.jpg', '#FF5336', 'ongoing'],
  ['Le Tambour des étoiles', 'Kofi Armah', 'Ghana', 'Fantasy', 'Manga', 'Français · English', 2000, 14, 96, 'Un jeune artisan frappe un tambour ancestral qui réveille les constellations Adinkra.', 'Quand un tambour ancien resurgit dans l’atelier de Kweku, la nuit ghanéenne s’embrase de constellations dorées. Chaque rythme ouvre un passage vers un royaume céleste oublié.', 'indigo', '◉', '/artworks/cover-tambour.jpg', '#F5B82E', 'ongoing'],
  ['Sable et lumière', 'Amara Diop', 'Bénin', 'Aventure', 'BD', 'Français', 1800, 6, 54, 'Sur les lagunes de Ganvié, deux sœurs suivent une carte lumineuse cachée dans un vieux portrait.', 'Awa et Fanta pensent connaître chaque chenal et chaque maison sur pilotis de leur lagune. Une carte mystérieuse les entraîne pourtant dans une chasse au trésor qui révèle le secret de leur grand-mère.', 'sand', '◇', '/artworks/cover-sable.jpg', '#25C4A4', 'completed'],
  ['La Gardienne du marché', 'Zuri Nwosu', 'Nigeria', 'Action', 'Comics', 'English · Français', 2500, 10, 82, 'À la tombée de la nuit à Lagos, une étudiante défend le marché grâce à ses gantelets d’énergie.', 'Chaque soir, Ada bondit au-dessus des allées illuminées pour repousser des créatures d’ombre invisibles aux passants. Le jour où son pouvoir attire des chasseurs rivaux, elle doit choisir son camp.', 'green', '✹', '/artworks/cover-gardienne.jpg', '#1ED2A0', 'ongoing'],
  ['Kora contre l’orage', 'Nafi Sarr', 'Sénégal', 'Action', 'Webtoon', 'Français', 1250, 16, 72, 'Kora façonne les sons et la foudre en boucliers géométriques au-dessus des falaises.', 'Chaque fréquence dessine une arme de lumière autour de Kora. Lorsqu’une tempête colossale menace d’engloutir la côte atlantique, elle devient le seul rempart de sa ville.', 'storm', 'ϟ', '/artworks/cover-kora.jpg', '#38BDF8', 'new'],
  ['Le Palais des reflets', 'Sira Diallo', 'Bénin', 'Fantasy', 'Comics', 'Français', 2200, 8, 68, 'Dans une galerie de miroirs anciens entre Abomey et Porto-Novo, chaque reflet montre un autre destin.', 'En franchissant les portes scellées du vieux palais, Nènè découvre des miroirs de bronze ouvrant sur des mondes parallèles. Un seul chemin ramène chez elle — mais lequel mérite d’exister ?', 'silver', '◇', '/artworks/cover-palais.jpg', '#E5533D', 'new'],
  ['Après le dernier train', 'Tunde Okafor', 'Nigeria', 'Science-fiction', 'Comics', 'English', 2300, 7, 58, 'Dans une mégapole suspendue sous la pluie néon, un train fantôme traverse les nuages sans conducteur.', 'Sola monte à bord du dernier maglev de minuit pour retrouver son frère disparu. Chaque station dévoile un étage interdit de la métropole et un indice explosif.', 'blue', '↟', '/artworks/cover-train.jpg', '#38BDF8', 'ongoing'],
  ['Le Carnaval des ombres', 'Aïcha Kaboré', 'Burkina Faso', 'Fantasy', 'Comics', 'Français', 2400, 9, 76, 'Pendant la nuit des lanternes, les masques du carnaval libèrent des esprits d’encre et d’or.', 'Kadi remarque que son ombre ne lui obéit plus. Lanterne au poing, elle plonge au cœur d’une fête féerique où chaque masque dissimule une créature prête à négocier son nom.', 'plum', '◈', '/artworks/cover-carnaval.jpg', '#B56BFF', 'ongoing'],
  ['Gombo Galaxy', 'Zuri Nwosu', 'Nigeria', 'Humour', 'Webtoon', 'English', 1000, 18, 52, 'Une cheffe intrépide sert du riz jollof cosmique et du gombo stellaire aux aliens affamés.', 'À bord de sa cantine orbitale, Bisi enflamme son wok pour impressionner les gourmets de toute la galaxie. L’arrivée d’un critique intergalactique redouté transforme son service en chaos hilarant.', 'lime', '✳', '/artworks/cover-gombo.jpg', '#F5B82E', 'ongoing'],
  ['L’Atelier des nuages', 'Idrissa Traoré', 'Niger', 'Fantasy', 'Manga', 'Français', 1900, 11, 66, 'Au sommet des falaises du Sahel, un apprenti tisserand apprend à filer de vrais nuages de pluie.', 'Dans une vallée assoiffée, Issa intègre l’atelier céleste de la dernière tisseuse de nuages. Il découvre bientôt que chaque fil doré exige un souvenir en échange.', 'sky', '☁', '/artworks/cover-nuages.jpg', '#60A5FA', 'completed'],
  ['L’été des lucioles', 'Lina Mensah', 'Côte d’Ivoire', 'Romance', 'Manga', 'Français · English', 1700, 8, 56, 'À Abidjan, deux anciens amis d’enfance se retrouvent au crépuscule près d’un terrain de basket.', 'De retour au quartier après des années d’absence, Aya retrouve Yao sous une pluie de lucioles dorées. Il a oublié leur promesse d’enfance, mais jamais son éclat de rire.', 'pink', '♡', '/artworks/cover-lucioles.jpg', '#F472B6', 'new'],
  ['Les Cartes de Yaa', 'Lina Mensah', 'Côte d’Ivoire', 'Action', 'Manga', 'Français', 1800, 9, 60, 'Yaa voit apparaître des trajectoires lumineuses avant que les rues de la ville ne se déplacent.', 'Dans une métropole qui réorganise ses quartiers chaque nuit, Yaa saute de toit en toit pour guider les égarés. Un tracé inconnu la mène vers un secret enfoui de son passé.', 'violet', '⌗', undefined, '#9280FF', 'ongoing'],
  ['Le Quartier des possibles', 'Sira Diallo', 'Bénin', 'Aventure', 'BD', 'Français', 1600, 5, 44, 'Quatre amis cartographient les passages secrets et cours cachées de Porto-Novo.', 'Une vieille porte entrouverte mène vers une cour suspendue hors du temps. La bande décide d’en tracer la carte avant que les adultes n’effacent la moindre trace.', 'cobalt', '⌖', undefined, '#3B82F6', 'completed'],
  ['Mina et la ville pliée', 'Aïcha Kaboré', 'Burkina Faso', 'Fantasy', 'BD', 'Français', 1200, 4, 34, 'Mina découvre que sa ville entière se replie sur elle-même comme un origami géant.', 'Un raccourci dans une ruelle transporte Mina sur une version miniature de sa cité. Pour rentrer, elle s’allie à un cartographe aveugle qui lit les plis du vent.', 'lavender', '⌘', undefined, '#A78BFA', 'completed'],
  ['Les Dimanches de Pape', 'Moussa Fall', 'Sénégal', 'Humour', 'Webtoon', 'Français', 900, 15, 42, 'Pape a un plan infaillible pour chaque dimanche. Aucun ne survit au petit-déjeuner.', 'Entre le match du quartier, le thieboudienne chez sa tante et une promesse un peu trop ambitieuse, Pape change chaque dimanche paisible en odyssée comique.', 'orange', '↗', undefined, '#FB923C', 'ongoing'],
  ['Le Baobab aux mille noms', 'Mariam Koné', 'Mali', 'Mythes & contes', 'BD', 'Français', 1300, 4, 38, 'Un arbre millénaire répond différemment à chaque voyageur qui murmure son nom.', 'À la lisière du village, le grand baobab conserve mille récits ancestraux. Binta tente de retrouver le nom oublié de sa lignée avant que l’arbre ne s’endorme.', 'earth', '✺', undefined, '#D97706', 'completed'],
  ['Deux cafés et un secret', 'Esi Boateng', 'Ghana', 'Romance', 'Webtoon', 'English · Français', 1100, 12, 40, 'Ama et Sena échangent leurs commandes de café et leurs mots doux sans jamais se croiser.', 'Un croquis glissé par erreur dans un sac à emporter lance une correspondance secrète entre deux habitués du même café d’Accra.', 'rose', '∞', undefined, '#FB7185', 'ongoing'],
  ['Un taxi pour demain', 'Nafi Sarr', 'Sénégal', 'Science-fiction', 'Comics', 'Français', 2100, 5, 50, 'Un taxi autonome reçoit une destination qui n’existera que le lendemain.', 'Dans un Dakar futuriste, Khady embarque dans un véhicule prédictif. Un soir, le tableau de bord l’envoie vers une adresse encore vide… où l’attend un témoin venu du futur.', 'night', '↗', undefined, '#6366F1', 'ongoing'],
  ['La Montagne qui chante', 'Kofi Armah', 'Ghana', 'Mythes & contes', 'Manga', 'Français · English', 1400, 6, 48, 'Un garçon suit une mélodie souterraine jusqu’à une caverne vivante.', 'Kojo entend un chant ancien vibrer sous les roches. Plus il s’enfonce dans la montagne, plus la grotte se transforme au rythme de ses propres souvenirs.', 'ochre', '⌁', undefined, '#F59E0B', 'completed'],
  ['Sur la route de Kélén', 'Moussa Fall', 'Sénégal', 'Aventure', 'BD', 'Français', 1750, 6, 52, 'Un vélo rouge, trois amis et une balade d’après-cours qui tourne à la grande épopée.', 'Leur sortie devait durer une heure. Avec une carte déchirée et un chien particulièrement rusé, elle devient l’aventure de leur été.', 'mint', '➶', undefined, '#10B981', 'completed'],
  ['La Clé de cuivre', 'Tunde Okafor', 'Nigeria', 'Fantasy', 'BD', 'English · Français', 2200, 5, 46, 'Une clé ouvre les portes des maisons que les gens n’ont pas encore construites.', 'Tomi peut visiter les lieux rêvés par les architectes et les enfants. Une porte scellée l’attire pourtant vers une cité que personne n’a jamais imaginée.', 'copper', '⌑', undefined, '#EA580C', 'ongoing'],
  ['Le Fleuve à l’envers', 'Mariam Koné', 'Mali', 'Mythes & contes', 'Comics', 'Français', 1500, 4, 40, 'Un jeune pêcheur remonte un fleuve qui coule mystérieusement vers sa propre source.', 'À l’aube, Sékou aperçoit un poisson d’argent nageant à contre-courant. Son sillage l’entraîne vers un village où les souvenirs précèdent les événements.', 'teal', '〰', undefined, '#14B8A6', 'completed'],
  ['Les Voisins du 12B', 'Esi Boateng', 'Ghana', 'Humour', 'Webtoon', 'Français · English', 950, 20, 44, 'Le nouvel immeuble de Jojo impose un règlement de copropriété complètement délirant.', 'Les locataires du 12B partagent une cour animée, un groupe WhatsApp incontrôlable et des manies hilarantes au fil des épisodes.', 'yellow', '▦', undefined, '#EAB308', 'ongoing'],
  ['Quand la pluie revient', 'Idrissa Traoré', 'Niger', 'Romance', 'Manga', 'Français', 1650, 6, 48, 'Maya et Oumar se croisent à chaque première pluie devant la même librairie fermée.', 'Ils ont grandi dans la même rue avant de suivre deux chemins opposés. Une saison sèche interminable les ramène face à face avec une promesse inachevée.', 'red', '☂', undefined, '#EF4444', 'completed'],
  ['Les Oiseaux de papier', 'Kofi Armah', 'Ghana', 'Aventure', 'Manga', 'Français · English', 2000, 7, 54, 'Des oiseaux en origami déposent sur le rebord d’Ebo des lettres sans adresse.', 'Intrigué par ces messages venus de tout le pays, Ebo part retrouver leurs destinataires et découvre un réseau secret de messagers nocturnes.', 'paper', '⌁', undefined, '#F5B82E', 'ongoing'],
] as const

const englishSynopses: Record<string, { short: string; long: string }> = {
  'demo-work-01': {
    short: 'In a Neo-Dakar swept by red winds, Aya discovers the hanging sky-gardens can speak.',
    long: 'Aya discovers that her city’s bioluminescent hanging gardens hold the living memories of everyone who ever lived there. When corporate drones threaten the grand sky-baobab, she must awaken the voice of the roots.',
  },
  'demo-work-02': {
    short: 'A young artisan strikes an ancestral talking drum that awakens glowing Adinkra constellations.',
    long: 'When an ancient drum resurfaces in Kweku’s workshop, the Ghanaian night ignites with luminous golden constellations. Every rhythm opens a gateway toward a forgotten celestial kingdom.',
  },
  'demo-work-03': {
    short: 'Across the lagoons of Ganvié, two Beninese sisters follow a glowing map hidden inside an old portrait.',
    long: 'Awa and Fanta thought they knew every waterway and stilt house on their lagoon. An unexpected glowing map leads them on a sunlit adventure uncovering their grandmother’s long-kept secret.',
  },
  'demo-work-04': {
    short: 'After nightfall in Lagos, a student defends the street market with kinetic energy gauntlets.',
    long: 'Every night, Ada leaps across neon-lit market aisles to fend off shadow beasts invisible to passersby. When her power attracts rival hunters, she must decide who deserves to learn her secret.',
  },
  'demo-work-05': {
    short: 'Kora shapes soundwaves and lightning into geometric shields above the Atlantic cliffs.',
    long: 'Every frequency weaves a luminous weapon around Kora. When a colossal violet storm threatens to swallow the coastal city, she becomes its only line of defense.',
  },
  'demo-work-06': {
    short: 'Inside an ancient mirror hall between Abomey and Porto-Novo, every reflection shows another destiny.',
    long: 'Stepping behind the sealed doors of the old palace, Nènè discovers bronze mirrors opening onto parallel realms. Only one path leads home—yet which world deserves to become real?',
  },
  'demo-work-07': {
    short: 'In a rain-slicked suspended megacity, a driverless maglev train races through the midnight clouds.',
    long: 'Sola boards the last midnight train to track down his missing brother. Each station reveals a hidden tier of the neon metropolis and an explosive clue.',
  },
  'demo-work-08': {
    short: 'During the night of lanterns, ceremonial carnival masks awaken spirits of ink and molten gold.',
    long: 'Kadi notices her shadow no longer obeys her steps. Lantern in hand, she plunges into a nocturnal festival where every mask conceals a living creature ready to bargain for her name.',
  },
  'demo-work-09': {
    short: 'A fearless orbital diner chef serves cosmic jollof rice and stellar okra to hungry aliens.',
    long: 'Aboard her neon space kitchen, Bisi fires up her wok to wow intergalactic diners. The sudden arrival of a feared cosmic food critic turns dinner service into hilarious chaos.',
  },
  'demo-work-10': {
    short: 'Atop sunlit Sahel cliffs, a young weaver apprentice learns to spin living rainclouds.',
    long: 'In a thirsty valley, Issa apprentices under the last cloud weaver. He soon discovers that every glowing thread spun into the sky asks for a precious memory in return.',
  },
  'demo-work-11': {
    short: 'In Abidjan, two childhood friends reunite at twilight beside a glowing neighborhood basketball court.',
    long: 'Returning home after years away, Aya meets Yao beneath a drift of golden fireflies. He forgot their childhood promise—yet he still recognizes her laugh instantly.',
  },
}

export const demoWorks: Work[] = stories.map((item, index) => {
  const id = 'demo-work-' + String(index + 1).padStart(2, '0')
  const en = englishSynopses[id]
  return {
    id,
    title: item[0],
    creator: item[1],
    country: item[2],
    genre: item[3],
    format: item[4],
    language: item[5],
    price: item[6],
    chapters: item[7],
    pages: item[8],
    description: item[9],
    longDescription: item[10],
    descriptionEn: en?.short,
    longDescriptionEn: en?.long,
    art: item[11],
    mark: item[12],
    coverImage: item[13],
    accentHex: item[14],
    status: item[15],
    is_demo: true,
    popularityRank: index + 1,
    featured: index < 5,
    reader_effect: index % 3 === 0 ? 'fade' : index % 3 === 1 ? 'slide' : 'none',
  }
})

export const HERO_SPOTLIGHT_IDS = [
  'demo-work-01', // Les Jardins de Niani (Webtoon Sci-Fi)
  'demo-work-02', // Le Tambour des étoiles (Manga Fantasy)
  'demo-work-03', // Sable et lumière (BD Aventure Bénin)
  'demo-work-04', // La Gardienne du marché (Comics Action)
  'demo-work-05', // Kora contre l'orage (Webtoon Action)
]

export const COVER_PRESETS = [
  { id: 'niani', labelFr: 'Néo-Dakar Sci-Fi', labelEn: 'Neo-Dakar Sci-Fi', src: '/artworks/cover-niani.jpg', accent: '#FF5336' },
  { id: 'tambour', labelFr: 'Constellations Shōnen', labelEn: 'Celestial Shōnen', src: '/artworks/cover-tambour.jpg', accent: '#F5B82E' },
  { id: 'sable', labelFr: 'Lagunes du Bénin BD', labelEn: 'Benin Lagoon BD', src: '/artworks/cover-sable.jpg', accent: '#25C4A4' },
  { id: 'gardienne', labelFr: 'Lagos Action Comics', labelEn: 'Lagos Action Comics', src: '/artworks/cover-gardienne.jpg', accent: '#1ED2A0' },
  { id: 'kora', labelFr: 'Tempête Webtoon', labelEn: 'Storm Action Webtoon', src: '/artworks/cover-kora.jpg', accent: '#38BDF8' },
  { id: 'palais', labelFr: 'Palais Royal Fantasy', labelEn: 'Royal Palace Fantasy', src: '/artworks/cover-palais.jpg', accent: '#E5533D' },
]

export function getPreviewPagesForWork(work: Work): PreviewStoryPage[] {
  if (work.id === 'demo-work-01') {
    return [
      {
        pageNumber: 1,
        imageSrc: '/artworks/page-niani-01.jpg',
        layout: 'full-page',
        panelLabelFr: 'PLANCHE 01 · OUVERTURE',
        panelLabelEn: 'PAGE 01 · OPENING',
        narrationFr: 'Néo-Dakar, secteur des tours de latérite. Chaque soir, le vent rouge réveille les jardins suspendus.',
        narrationEn: 'Neo-Dakar, laterite tower district. Every evening, the red wind awakens the hanging gardens.',
        dialogueSpeaker: 'Aya',
        dialogueFr: '« Une feuille dorée… Les racines du grand baobab appellent encore ce soir. »',
        dialogueEn: '“A golden leaf… The roots of the grand baobab are calling out again tonight.”',
      },
      {
        pageNumber: 2,
        imageSrc: '/artworks/cover-niani.jpg',
        layout: 'cinematic-top',
        cropPosition: '50% 18%',
        panelLabelFr: 'PLANCHE 02 · LE BALCON DU CIEL',
        panelLabelEn: 'PAGE 02 · SKY BALCONY',
        narrationFr: 'Au-dessus des ponts magnétiques, les anciens arbres gardent la mémoire intacte de toute la cité.',
        narrationEn: 'High above the maglev bridges, the ancient trees keep the city’s living memory intact.',
        dialogueSpeaker: 'Aya',
        dialogueFr: '« Personne d’autre n’entend ce murmure… Pourtant la lumière vient droit du dôme nord. »',
        dialogueEn: '“Nobody else hears that whisper… Yet the light is pulsing straight from the north dome.”',
      },
      {
        pageNumber: 3,
        imageSrc: '/artworks/cover-kora.jpg',
        layout: 'action-split',
        cropPosition: '50% 35%',
        panelLabelFr: 'PLANCHE 03 · L’ONDE D’ALERTE',
        panelLabelEn: 'PAGE 03 · SHOCKWAVE',
        narrationFr: 'Soudain, l’horizon crépite. Une décharge électromagnétique fend les nuages au-dessus des jardins.',
        narrationEn: 'Suddenly the horizon crackles. An electromagnetic surge splits the clouds above the sky-gardens.',
        dialogueSpeaker: 'Voix radio',
        dialogueFr: '« Alerte niveau 3 ! Les collecteurs du consortium descendent sur le secteur Niani ! »',
        dialogueEn: '“Level 3 alert! Consortium harvesters are descending on Sector Niani!”',
      },
      {
        pageNumber: 4,
        imageSrc: '/artworks/cover-niani.jpg',
        layout: 'cliffhanger',
        cropPosition: '50% 55%',
        panelLabelFr: 'PLANCHE 04 · LE SERMENT',
        panelLabelEn: 'PAGE 04 · THE VOW',
        narrationFr: 'Aya ajuste ses lunettes ambrées. Ce soir, le quartier découvrira ce que protègent vraiment les jardins.',
        narrationEn: 'Aya tightens her amber goggles. Tonight, the whole district will learn what the gardens truly guard.',
        dialogueSpeaker: 'Aya',
        dialogueFr: '« Si personne ne répond aux arbres… alors j’y vais moi-même. »',
        dialogueEn: '“If nobody answers the trees… then I’m going up there myself.”',
      },
    ]
  }

  const art = work.coverImage ?? '/artworks/page-niani-01.jpg'
  return [
    {
      pageNumber: 1,
      imageSrc: art,
      layout: 'cinematic-top',
      cropPosition: '50% 15%',
      panelLabelFr: 'PLANCHE 01 · PROLOGUE',
      panelLabelEn: 'PAGE 01 · PROLOGUE',
      narrationFr: work.description,
      narrationEn: work.descriptionEn ?? work.description,
      dialogueSpeaker: work.creator,
      dialogueFr: `« Bienvenue dans l’univers de ${work.title}. »`,
      dialogueEn: `“Welcome to the world of ${work.title}.”`,
    },
    {
      pageNumber: 2,
      imageSrc: art,
      layout: 'action-split',
      cropPosition: '50% 45%',
      panelLabelFr: 'PLANCHE 02 · L’ÉTINCELLE',
      panelLabelEn: 'PAGE 02 · THE SPARK',
      narrationFr: work.longDescription,
      narrationEn: work.longDescriptionEn ?? work.longDescription,
      dialogueSpeaker: 'Chapitre 1',
      dialogueFr: '« Tout bascule toujours au moment où l’on s’y attend le moins… »',
      dialogueEn: '“Everything always turns at the exact moment you least expect it…”',
    },
    {
      pageNumber: 3,
      imageSrc: '/artworks/page-niani-01.jpg',
      layout: 'full-page',
      panelLabelFr: 'PLANCHE 03 · EXTRAIT SÉQUENTIEL DÉMO',
      panelLabelEn: 'PAGE 03 · SEQUENTIAL DEMO PANEL',
      narrationFr: 'Exemple de mise en page multi-cases du lecteur Tchitchavi (les planches propres à chaque auteur seront servies en N2).',
      narrationEn: 'Multi-panel layout sample of the Tchitchavi reader (each author’s own chapters will stream from Supabase in N2).',
    },
    {
      pageNumber: 4,
      imageSrc: art,
      layout: 'cliffhanger',
      cropPosition: '50% 72%',
      panelLabelFr: 'PLANCHE 04 · SUITE AU CHAPITRE 2',
      panelLabelEn: 'PAGE 04 · CONTINUED IN CHAPTER 2',
      narrationFr: `Fin de l’aperçu gratuit du Chapitre 1 de « ${work.title} » (${work.chapters} chapitres · ${work.pages} pages).`,
      narrationEn: `End of Chapter 1 free preview for “${work.title}” (${work.chapters} chapters · ${work.pages} pages).`,
    },
  ]
}
