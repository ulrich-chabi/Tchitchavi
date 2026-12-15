export type Creator = {
  id: string
  name: string
  country: string
  bio: string
  bioEn: string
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
  art: string
  mark: string
  is_demo: true
  popularityRank?: number
  pass_eligible?: boolean
  preorder_open?: boolean
  featured?: boolean
  reader_effect?: 'none' | 'fade' | 'slide'
}

export const demoCreators: Creator[] = [
  { id: 'creator-01', name: 'Nafi Sarr', country: 'Sénégal', bio: 'Des récits de science-fiction au rythme de Dakar.', bioEn: 'Science-fiction stories set to the rhythm of Dakar.', is_demo: true },
  { id: 'creator-02', name: 'Kofi Armah', country: 'Ghana', bio: 'Mythes inventés et grandes aventures.', bioEn: 'Invented myths and sweeping adventures.', is_demo: true },
  { id: 'creator-03', name: 'Amara Diop', country: 'Bénin', bio: 'Des mondes où Cotonou et les lagunes prennent forme.', bioEn: 'Worlds where Cotonou and the lagoons take physical shape.', is_demo: true },
  { id: 'creator-04', name: 'Zuri Nwosu', country: 'Nigeria', bio: 'Comics d’action et héroïnes du quotidien.', bioEn: 'Action comics and everyday heroines.', is_demo: true },
  { id: 'creator-05', name: 'Aïcha Kaboré', country: 'Burkina Faso', bio: 'La mémoire familiale rencontre le fantastique.', bioEn: 'Family memory meets the fantastic.', is_demo: true },
  { id: 'creator-06', name: 'Moussa Fall', country: 'Sénégal', bio: 'Des webtoons drôles, tendres et urbains.', bioEn: 'Warm, funny, urban webtoons.', is_demo: true },
  { id: 'creator-07', name: 'Lina Mensah', country: 'Côte d’Ivoire', bio: 'Histoires d’amitié et de grands départs.', bioEn: 'Stories of friendship and bold new beginnings.', is_demo: true },
  { id: 'creator-08', name: 'Tunde Okafor', country: 'Nigeria', bio: 'Aventure et futur proche en bandes dessinées.', bioEn: 'Near-future adventures in graphic novel form.', is_demo: true },
  { id: 'creator-09', name: 'Mariam Koné', country: 'Mali', bio: 'Contes originaux inspirés des veillées.', bioEn: 'Original tales inspired by evening storytelling.', is_demo: true },
  { id: 'creator-10', name: 'Esi Boateng', country: 'Ghana', bio: 'Romances contemporaines pleines de malice.', bioEn: 'Playful contemporary romances.', is_demo: true },
  { id: 'creator-11', name: 'Idrissa Traoré', country: 'Niger', bio: 'Fantasy et créatures imaginaires.', bioEn: 'Fantasy worlds and imagined creatures.', is_demo: true },
  { id: 'creator-12', name: 'Sira Diallo', country: 'Bénin', bio: 'Des personnages qui réinventent Porto-Novo et leur ville.', bioEn: 'Characters who reimagine Porto-Novo and their city.', is_demo: true },
]

const stories = [
  ['Les Jardins de Niani', 'Nafi Sarr', 'Sénégal', 'Science-fiction', 'Webtoon', 'Français', 1500, 4, 32, 'Dans un Dakar traversé par les vents rouges, Aya entend les arbres lui parler.', 'Aya découvre que les jardins suspendus de sa ville gardent la mémoire de ceux qui y ont vécu. Pour sauver son quartier, elle devra écouter ce que les racines murmurent.', 'coral', '✳'],
  ['Le Tambour des étoiles', 'Kofi Armah', 'Ghana', 'Fantasy', 'Manga', 'Français · English', 2000, 6, 58, 'Un jeune luthier fabrique un tambour qui réveille les constellations.', 'Quand un tambour ancien revient dans l’atelier de Kweku, la nuit ghanéenne se couvre de chemins lumineux. Chaque rythme ouvre un passage vers une histoire oubliée.', 'indigo', '◉'],
  ['Sable et lumière', 'Amara Diop', 'Bénin', 'Aventure', 'BD', 'Français', 1800, 3, 44, 'Deux sœurs suivent une carte dessinée au dos d’une vieille photographie.', 'Awa et Fanta pensent connaître chaque ruelle de leur ville. Une carte inattendue les entraîne pourtant vers un secret dont leur grand-mère n’a jamais parlé.', 'sand', '◇'],
  ['La Gardienne du marché', 'Zuri Nwosu', 'Nigeria', 'Action', 'Comics', 'English · Français', 2500, 5, 60, 'Une étudiante protège les petits commerces grâce à un pouvoir inattendu.', 'Chaque nuit, Ada défend les allées du marché contre des créatures invisibles aux autres. Le jour où son pouvoir attire trop d’attention, elle doit choisir qui mérite de connaître son secret.', 'green', '✹'],
  ['Mina et la ville pliée', 'Aïcha Kaboré', 'Burkina Faso', 'Fantasy', 'BD', 'Français', 1200, 2, 28, 'Mina découvre que sa ville se plie comme une feuille de papier.', 'Un raccourci dans une ruelle transporte Mina sur une version miniature de sa ville. Elle y cherche le chemin du retour, aidée par un cartographe qui ne sait plus lire les cartes.', 'lavender', '⌘'],
  ['Les Dimanches de Pape', 'Moussa Fall', 'Sénégal', 'Humour', 'Webtoon', 'Français', 900, 8, 40, 'Pape a un plan pour chaque dimanche. Aucun ne se déroule comme prévu.', 'Entre le match du quartier, le repas chez sa tante et une promesse un peu trop ambitieuse, Pape transforme chaque dimanche ordinaire en aventure mémorable.', 'orange', '↗'],
  ['L’été des lucioles', 'Lina Mensah', 'Côte d’Ivoire', 'Romance', 'Manga', 'Français · English', 1700, 4, 46, 'Deux voisins se retrouvent chaque soir au bord d’un terrain de basket.', 'Aya revient dans le quartier après plusieurs années. Yao ne se souvient pas de leur promesse d’enfance, mais il reconnaît toujours son rire.', 'pink', '♡'],
  ['Après le dernier train', 'Tunde Okafor', 'Nigeria', 'Science-fiction', 'Comics', 'English', 2300, 3, 48, 'Dans une mégapole suspendue, un train continue de rouler sans conducteur.', 'Sola monte dans le dernier train de la nuit pour retrouver son frère. Chaque station révèle une autre version de la ville et un indice sur sa disparition.', 'blue', '↟'],
  ['Le Baobab aux mille noms', 'Mariam Koné', 'Mali', 'Mythes & contes', 'BD', 'Français', 1300, 3, 36, 'Un arbre ancien répond différemment à chaque personne qui l’appelle.', 'Au bord du village, le baobab connaît mille noms et mille histoires. Binta tente de retrouver celui de sa famille avant que l’arbre perde la mémoire.', 'earth', '✺'],
  ['Deux cafés et un secret', 'Esi Boateng', 'Ghana', 'Romance', 'Webtoon', 'English · Français', 1100, 7, 35, 'Ama et Sena échangent leurs commandes de café sans jamais se rencontrer.', 'Un message glissé par erreur dans un sac de café lance une correspondance entre deux personnes qui fréquentent le même petit établissement.', 'rose', '∞'],
  ['L’Atelier des nuages', 'Idrissa Traoré', 'Niger', 'Fantasy', 'Manga', 'Français', 1900, 5, 54, 'Un apprenti tisserand apprend à fabriquer des nuages.', 'Dans un village où la pluie se fait rare, Issa entre en apprentissage chez la dernière tisseuse de nuages. Il découvre que chaque fil demande une histoire en échange.', 'sky', '☁'],
  ['Le Quartier des possibles', 'Sira Diallo', 'Bénin', 'Aventure', 'BD', 'Français', 1600, 4, 42, 'Quatre amis cartographient les passages secrets de leur quartier.', 'Une vieille porte s’ouvre sur une cour inconnue. Le groupe décide d’en dessiner la carte avant que les adultes n’en effacent les traces.', 'cobalt', '⌖'],
  ['Un taxi pour demain', 'Nafi Sarr', 'Sénégal', 'Science-fiction', 'Comics', 'Français', 2100, 3, 50, 'Un taxi autonome reçoit une destination qui n’existe pas encore.', 'Dans un Dakar futuriste, Khady prend la route avec un véhicule qui prédit les embouteillages. Un soir, le GPS l’envoie vers une adresse qui apparaîtra le lendemain.', 'night', '↗'],
  ['La Montagne qui chante', 'Kofi Armah', 'Ghana', 'Mythes & contes', 'Manga', 'Français · English', 1400, 4, 48, 'Un garçon entend une mélodie sous les pierres de la montagne.', 'Kojo suit une voix chantée jusqu’à une grotte qui change de taille selon la personne qui y entre. Au fond, quelqu’un attend depuis très longtemps.', 'ochre', '⌁'],
  ['Gombo Galaxy', 'Zuri Nwosu', 'Nigeria', 'Humour', 'Webtoon', 'English', 1000, 9, 45, 'Une cheffe de cantine sert des plats venus de planètes voisines.', 'Les clients de Bisi veulent toujours goûter quelque chose de nouveau. L’arrivée d’un critique intergalactique bouleverse la cuisine et les recettes de la semaine.', 'lime', '✳'],
  ['Le Carnaval des ombres', 'Aïcha Kaboré', 'Burkina Faso', 'Fantasy', 'Comics', 'Français', 2400, 4, 62, 'Au carnaval, les ombres des danseurs prennent vie.', 'Kadi remarque que son ombre ne suit plus ses mouvements. Pour la retrouver, elle traverse une fête où chaque masque cache une créature inventée.', 'plum', '◈'],
  ['Sur la route de Kélén', 'Moussa Fall', 'Sénégal', 'Aventure', 'BD', 'Français', 1750, 5, 52, 'Un vélo rouge et trois amis prennent la route après l’école.', 'Leur excursion devait durer une heure. Elle devient une chasse au trésor, avec une carte imprécise et un chien qui semble connaître le chemin.', 'mint', '➶'],
  ['Les Cartes de Yaa', 'Lina Mensah', 'Côte d’Ivoire', 'Action', 'Manga', 'Français', 1800, 4, 56, 'Yaa voit les itinéraires possibles avant que les rues ne changent.', 'Dans une ville qui se transforme chaque nuit, Yaa guide les habitants jusqu’à chez eux. Un nouveau chemin la conduit vers une partie inconnue de sa propre histoire.', 'violet', '⌗'],
  ['La Clé de cuivre', 'Tunde Okafor', 'Nigeria', 'Fantasy', 'BD', 'English · Français', 2200, 3, 46, 'Une clé ouvre les portes des maisons qui n’ont pas encore été construites.', 'Tomi peut visiter les lieux que les gens rêvent de bâtir. Une porte verrouillée l’attire pourtant vers un avenir que personne n’a encore imaginé.', 'copper', '⌑'],
  ['Le Fleuve à l’envers', 'Mariam Koné', 'Mali', 'Mythes & contes', 'Comics', 'Français', 1500, 3, 40, 'Un pêcheur remonte un fleuve qui coule vers sa source.', 'À l’aube, Sékou aperçoit un poisson qui nage à contre-courant. Il suit son sillage jusqu’à un village où les souvenirs arrivent avant les événements.', 'teal', '〰'],
  ['Les Voisins du 12B', 'Esi Boateng', 'Ghana', 'Humour', 'Webtoon', 'Français · English', 950, 10, 38, 'Le nouvel immeuble de Jojo a un règlement de copropriété très surprenant.', 'Les habitants du 12B partagent une cour, un groupe de messagerie et une collection de petites habitudes qu’ils découvrent au fil des épisodes.', 'yellow', '▦'],
  ['Quand la pluie revient', 'Idrissa Traoré', 'Niger', 'Romance', 'Manga', 'Français', 1650, 4, 48, 'Maya et Oumar se retrouvent chaque saison devant une boutique fermée.', 'Ils ont grandi dans la même rue, puis choisi des chemins différents. Une longue saison sèche les ramène au même endroit, avec une conversation en attente.', 'red', '☂'],
  ['Le Palais des reflets', 'Sira Diallo', 'Bénin', 'Fantasy', 'Comics', 'Français', 2600, 5, 64, 'Un miroir ancien reflète les choses que l’on n’a pas encore osé faire.', 'Dans le palais fermé de sa ville, Nènè trouve une galerie de miroirs qui racontent des possibles. Elle devra décider lequel mérite de devenir réel.', 'silver', '◇'],
  ['Kora contre l’orage', 'Nafi Sarr', 'Sénégal', 'Action', 'Webtoon', 'Français', 1250, 6, 34, 'Kora transforme les sons de son quartier en boucliers lumineux.', 'Chaque bruit dessine une forme différente autour de Kora. Quand une tempête coupe la ville de ses repères, sa capacité devient le seul moyen de guider les voisins.', 'storm', 'ϟ'],
  ['Les Oiseaux de papier', 'Kofi Armah', 'Ghana', 'Aventure', 'Manga', 'Français · English', 2000, 4, 52, 'Des oiseaux en origami rapportent à Ebo des lettres sans adresse.', 'Ebo reçoit des messages d’inconnus sur des oiseaux pliés. Il part chercher leurs destinataires et découvre un réseau de correspondances à travers tout le pays.', 'paper', '⌁'],
] as const

export const demoWorks: Work[] = stories.map((item, index) => ({
  id: 'demo-work-' + String(index + 1).padStart(2, '0'),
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
  art: item[11],
  mark: item[12],
  is_demo: true,
  popularityRank: index < 2 ? index : index + 1,
  featured: index < 3,
  reader_effect: index % 3 === 0 ? 'fade' : index % 3 === 1 ? 'slide' : 'none',
}))
