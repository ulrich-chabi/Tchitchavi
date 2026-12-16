import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowRight, ChevronRight, Globe2,
  Heart, Menu, Moon, Search, SlidersHorizontal, Sun, X, ChevronLeft, ChevronRight as ChevronRightIcon,
} from 'lucide-react'
import { demoCreators, demoWorks, type Work } from './data/demoWorks'
import { fetchPreviewPages, fetchPublicBundles, fetchValidatedTranslation, fetchWorkChapters, fetchWorks, type CatalogBundle, type PreviewAccess, type PreviewPage, type WorkChapter, usesSupabase } from './lib/catalog'
import { addWorkComment, addWorkToShelf, authClient, createReaderShelf, fetchFavorites, fetchLibrary, fetchProfileRole, fetchPublicReaderShelf, fetchReaderPreorders, fetchReaderShelves, fetchWorkComments, isFavorite, isFollowingCreator, removeWorkFromShelf, requestPasswordReset, saveReadingProgress, setCreatorFollow, setFavorite, setReaderShelfPublic, signIn, signOut, signUp, updateAccountPassword, type LibraryWork, type ReaderPreorder, type ReaderShelf, type WorkComment } from './lib/auth'
import type { User } from '@supabase/supabase-js'
import { appendChapterWithPages, createDraftWithPages, createMyCreator, fetchCreatorDashboardMetrics, fetchMyCreator, fetchMyWorks, fetchPublicCreator, publishCreatorChapter, type CreatorAccount, type CreatorDashboardMetrics, type CreatorWorkSummary } from './lib/creator'
import { fetchChapterPrice, fetchWorkPrice, simulateBundlePurchase, simulateChapterPurchase, simulatePreorder, simulatePurchase, type WorkPrice } from './lib/checkout'
import { WorkReviews } from './components/WorkReviews'
import { ReportForm } from './components/ReportForm'
import { AdminModeration } from './components/AdminModeration'
import { CreatorWithdrawals } from './components/CreatorWithdrawals'
import { CreatorAIStudio } from './components/CreatorAIStudio'
import { SimilarStories } from './components/SimilarStories'
import { ReadingPass } from './components/ReadingPass'
import { ReaderDevices } from './components/ReaderDevices'
import { CreatorSupport } from './components/CreatorSupport'
import { ReaderNotifications } from './components/ReaderNotifications'
import { ReaderOfflineDownloads } from './components/ReaderOfflineDownloads'
import { CreatorBundles } from './components/CreatorBundles'
import { CreatorCurationRequest } from './components/CreatorCurationRequest'
import { ReaderProfileSettings } from './components/ReaderProfileSettings'
import { PublicReaderProfile } from './components/PublicReaderProfile'
import { prepareCreatorPages } from './lib/pdfPages'
import { CreatorResources } from './components/CreatorResources'
import { ReaderReferralPanel } from './components/ReaderReferralPanel'
import { CreatorAnalytics } from './components/CreatorAnalytics'
import { completeOfflineDownload, hasOfflinePage, prepareOfflineChapter, readOfflineChapter, saveOfflineProgress, storeEncryptedOfflinePage } from './lib/offlineReader'
import { CommentReportPicker } from './components/CommentReportPicker'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import { Analytics } from '@vercel/analytics/react'
import './App.css'

type Page = 'home' | 'discover' | 'work' | 'reader' | 'account' | 'creator' | 'trust' | 'shared-shelf' | 'reader-profile' | 'not-found'
type Language = 'fr' | 'en'

const copy = {
  fr: {
    navDiscover: 'Découvrir', navCreators: 'Créateurs', navPass: 'Sélections',
    skipToContent: 'Passer au contenu principal', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu',
    eyebrow: 'LES HISTOIRES D’ICI VONT LOIN', hero: 'Des mondes à ouvrir.\nDes voix à faire vivre.',
    intro: 'Mangas, BD, comics et webtoons imaginés par des créateurs africains. Lisez un aperçu, trouvez votre prochaine histoire et gardez vos achats dans votre bibliothèque.',
    explore: 'Explorer les histoires', latest: 'Les dernières parutions',
    latestSub: 'Des univers nouveaux, directement depuis leurs créateurs.', seeAll: 'Tout découvrir',
    pick: 'À découvrir', pickSub: 'Des histoires choisies pour commencer.',
    makers: 'Des histoires, des créateurs, une place pour chacun.',
    makersSub: 'Tchitchavi accompagne les voix qui racontent le continent et ses diasporas.',
    become: 'Parcourir les histoires', quote: 'Chaque histoire ouvre une porte. À vous de choisir le monde.',
    search: 'Titre, créateur, genre…', all: 'Toutes les histoires', results: 'œuvres à découvrir',
    genres: 'Tous les genres', formats: 'Tous les formats', emptyTitle: 'On prépare les prochaines histoires',
    emptyBody: 'Aucune œuvre ne correspond à cette recherche. Modifiez vos filtres ou parcourez tout le catalogue.',
    reset: 'Effacer les filtres', retry: 'Réessayer', loading: 'Les histoires arrivent…',
    demo: 'Catalogue de démonstration', demoLabel: 'DÉMO', back: 'Retour au catalogue',
    readPreview: 'Lire l’aperçu gratuit', from: 'À partir de', pages: 'pages', chapters: 'chapitres',
    by: 'Par', about: 'À propos de l’histoire',
    readerPreview: 'Aperçu gratuit', readerNote: 'Ceci est un aperçu. Les pages réservées aux acheteurs restent protégées.',
    previewEnd: 'Fin de l’aperçu', theme: 'Changer le thème', language: 'Changer de langue',
    creatorsHeading: 'Les voix derrière les histoires', creatorsIntro: 'Découvrez les créateurs et les univers qu’ils imaginent.',
    creatorWorkSingular: 'œuvre au catalogue', creatorWorksCount: 'œuvres au catalogue',
    resultSingular: 'œuvre à découvrir',
    toplineLeft: 'Des histoires qui nous ressemblent.', toplineRight: 'Une scène ouverte aux imaginaires africains',
    seeLatest: 'Voir les nouveautés', heroNote: 'Pour les lecteurs. Pour celles et ceux qui racontent.',
    heroCaptionLine1: 'Des histoires', heroCaptionLine2: 'sans frontières', heroDemoCounter: 'Histoires de démonstration',
    heroDemoBadge: 'CATALOGUE DÉMO', heroSideLabel: 'UNE NOUVELLE PAGE S’OUVRE',
    introStripText: 'Un espace dédié aux mangas, BD, comics et webtoons d’Afrique et de sa diaspora.', introStripLink: 'Notre catalogue',
    catalogKicker: 'LE CATALOGUE', catalogFootNote: 'Chaque œuvre porte la signature de son créateur.',
    spiritIndex: 'L’ESPRIT TCHITCHAVI',
    selectionDemoKicker: 'SÉLECTION DE DÉMONSTRATION', selectionLiveKicker: 'SÉLECTION TCHITCHAVI',
    signupKicker: 'TCHITCHAVI, C’EST AUSSI VOUS', signupBody: 'Vos prochaines histoires préférées sont peut-être déjà en train de s’écrire.', signupCta: 'Explorer les œuvres',
    notFoundKicker: '404 · PAGE INTROUVABLE',
    pageWord: 'Page',
    loadingPreorders: 'Chargement des précommandes…',
    footer: 'Les histoires africaines méritent leur espace.',
    footerNote: 'Une plateforme indépendante, faite pour les lecteurs et les créateurs.',
    footerExplore: 'EXPLORER', footerAllWorks: 'Toutes les œuvres', footerGenres: 'Par genre', footerApproach: 'Les créateurs',
    footerTrust: 'INFORMATIONS', footerTerms: 'Conditions d’utilisation', footerRefunds: 'Achats et remboursements', footerPrivacy: 'Données et confidentialité', footerCookies: 'Cookies et stockage local', footerContent: 'Règles de contenu', footerCopyright: 'Droits d’auteur', footerCreator: 'Repères créateurs',
    footerOperator: 'Identité de l’opérateur et coordonnées à compléter avant le lancement.',
    network: 'Le catalogue n’a pas pu être chargé.',
    notFoundTitle: 'Cette page est introuvable.', notFoundBody: 'L’adresse est peut-être incorrecte ou cette page a été déplacée. Cherchez une œuvre ou reprenez votre découverte.',
    notFoundSearch: 'Rechercher une œuvre', notFoundSearchAction: 'Chercher', notFoundHome: 'Retour à l’accueil',
    account: 'Mon compte', signIn: 'Se connecter', home: 'Accueil', discoveryKicker: 'LA BIBLIOTHÈQUE TCHITCHAVI', discoveryIntro: 'Des histoires originales, imaginées par des créateurs africains.',
    searchWork: 'Rechercher une œuvre', languageFilter: 'Filtrer par langue', allLanguages: 'Toutes les langues', countryFilter: 'Filtrer par pays', allCountries: 'Tous les pays',
    priceFilter: 'Filtrer par prix', allPrices: 'Tous les prix', free: 'Gratuit', under1500: 'Moins de 1 500 XOF', from1500to2500: '1 500 à 2 500 XOF', over2500: 'Plus de 2 500 XOF', sortWorks: 'Trier les œuvres', popular: 'Populaires', newest: 'Nouveautés', priceLow: 'Prix croissant', priceHigh: 'Prix décroissant',
    demoWorks: 'Œuvres de démonstration', publishedWorks: 'Œuvres publiées', clearFilters: 'Effacer les filtres', currency: 'Devise', noPrice: 'Prix indisponible', originalStory: 'Histoire originale',
    buyPack: 'Acheter le pack', simulation: 'Simulation…', preorder: 'Précommander (simulation)', testPurchase: 'Tester l’achat simulé', favorites: 'Dans mes favoris', addFavorite: 'Ajouter aux favoris', wait: 'Un instant…',
    community: 'COMMUNAUTÉ', conversation: 'La conversation', conversationIntro: 'Échangez avec respect autour de cette histoire.', demoComments: 'Les commentaires de démonstration ne représentent pas de vrais lecteurs. La conversation sera ouverte sur le catalogue connecté.',
    loadingComments: 'Chargement des commentaires…', commentsError: 'Les commentaires n’ont pas pu être chargés.', noComments: 'Aucun commentaire pour le moment. Lancez la conversation.', yourComment: 'Votre commentaire', commentPlaceholder: 'Restez bienveillant et respectueux…', publish: 'Publier',
    creatorProfileHeading: 'PROFIL CRÉATEUR', creatorDemoFlag: 'PROFIL FICTIF · DÉMONSTRATION', followCreator: 'Suivre', followingCreator: 'Suivi', creatorBack: 'Retour à l’œuvre', creatorBackGeneric: 'Retour', creatorBioLoading: 'Chargement de la biographie…', creatorBioFailed: 'La biographie n’a pas pu être chargée. Les œuvres restent consultables.', creatorCatalogKicker: 'SON CATALOGUE', creatorStoriesHeading: 'Les histoires de',
    creatorProfileLink: 'CRÉÉ PAR · VOIR LE PROFIL', preorderInfo: 'Aucun débit réel. Les pages restent privées avant publication; la précommande simulée ajoutera l’œuvre à votre bibliothèque à sa sortie.',
    purchaseInfo: 'Aucun débit réel en mode démo (simulation activable sur Supabase). Paiements prévus pour le Bénin et l’Afrique de l’Ouest (FCFA) : MTN MoMo, Moov Money, Celtiis Cash, Wave, Orange Money et cartes bancaires.',
    paymentChannelsLabel: 'Moyens prévus (Bénin & Afrique de l’Ouest · FCFA) : MTN MoMo · Moov Money · Celtiis Cash · Wave · Orange Money · Visa / Mastercard',
    passEligibility: 'Cette œuvre fait partie du catalogue Pass.', passLink: 'Voir le Pass', chooseChapter: 'Choisir un chapitre', loadChapters: 'Chargement des chapitres publiés…', chapterPrice: 'Prix du chapitre : ',
    noChapterPrice: 'Aucun prix pour ce chapitre dans cette devise.', noPublishedChapters: 'Aucun chapitre publié pour l’instant.', simulationNoCharge: 'Aucun débit réel en mode simulé.', buyChapter: 'Acheter ce chapitre', offlineDownload: 'Télécharger hors ligne',
    forgotHeading: 'Récupérez votre compte.', signupHeading: 'Créez votre espace lecteur.', signinHeading: 'Retrouvez vos histoires.', resetHeading: 'Choisissez un nouveau mot de passe.',
    resetIntro: 'Utilisez au moins huit caractères. Après l’enregistrement, vous pourrez vous reconnecter avec ce mot de passe.', forgotIntro: 'Un lien sécurisé sera envoyé à l’adresse associée à votre compte.', signinIntro: 'Connectez-vous pour retrouver vos achats et votre progression de lecture.',
    noBackendIntro: 'La création de compte sera activée dès que le projet Supabase sera configuré.', noBackendMessage: 'Les comptes sont indisponibles dans la démo locale. Le catalogue et les aperçus de démonstration restent accessibles.',
    displayName: 'Nom affiché', emailAddress: 'Adresse courriel', password: 'Mot de passe', newPassword: 'Nouveau mot de passe', savePassword: 'Enregistrer le nouveau mot de passe', save: 'Enregistrement…',
    sendReset: 'Envoyer le lien de récupération', createAccount: 'Créer mon compte', forgotPassword: 'Mot de passe oublié ?', alreadyAccount: 'Déjà un compte ? Connectez-vous.', noAccount: 'Pas encore de compte ? Créez-en un.',
    resetSent: 'Si cette adresse possède un compte, un lien de récupération vient d’être envoyé. Vérifiez votre boîte de réception.', passwordUpdated: 'Votre mot de passe a été modifié. Vous pouvez maintenant vous reconnecter.', accountConfirmed: 'Compte créé. Consultez votre courriel pour confirmer votre adresse avant de vous connecter.', accountReady: 'Votre compte est prêt.', signedIn: 'Vous êtes connecté.',
    signInFailed: 'Connexion impossible. Vérifiez votre adresse et votre mot de passe, puis réessayez.', forgotFailed: 'La demande de récupération n’a pas pu être envoyée. Vérifiez l’adresse et réessayez.', resetFailed: 'Le nouveau mot de passe n’a pas pu être enregistré. Vérifiez qu’il contient au moins huit caractères.', signupFailed: 'Création du compte impossible. Vérifiez les champs ou réessayez plus tard.',
    accountEyebrow: 'TCHITCHAVI · VOTRE ESPACE', welcomeBack: 'Ravi de vous retrouver.', connectedWith: 'Connecté avec', purchasesBelong: 'Vos achats restent rattachés à ce compte.', libraryHeading: 'Ma bibliothèque', loadingLibrary: 'Chargement de votre bibliothèque…', libraryLoadError: 'Votre espace lecteur n’a pas pu être chargé. Réouvrez votre compte pour réessayer.', emptyLibrary: 'Votre bibliothèque est encore vide. Les œuvres achetées apparaîtront ici.',
    resumeReading: 'Reprendre la lecture', openWork: 'Ouvrir l’œuvre', pageProgress: 'Progression · page', preorders: 'Mes précommandes', noPreorders: 'Aucune précommande pour le moment. Les œuvres ouvertes à la précommande apparaissent dans Découvrir.', preorderFulfilled: 'Publié · ajouté à votre bibliothèque', preorderProcessing: 'En préparation · pages encore privées', preorderStatus: 'Statut :', simulatedNoCharge: 'simulation sans débit réel',
    favouritesHeading: 'Mes favoris', loadingFavourites: 'Chargement des favoris…', fromLabel: 'Par', removeFavourite: 'Retirer des favoris', emptyFavourites: 'Aucun favori pour le moment. Enregistrez une œuvre depuis sa fiche.', shelvesHeading: 'Mes étagères', newShelfName: 'Nom de la nouvelle étagère', shelfPlaceholder: 'À lire, mes coups de cœur…', create: 'Créer', saving: 'Enregistrement…', addWorkToShelf: 'Ajouter une œuvre à une étagère', chooseShelf: 'Choisir une étagère', chooseWork: 'Choisir une œuvre', addToShelf: 'Ajouter à l’étagère', makePrivate: 'Rendre privée', shareList: 'Partager la liste', openPublicPage: 'Ouvrir la page publique', shelfVisible: 'Liste visible aux personnes ayant son lien.', remove: 'Retirer', emptyShelf: 'Cette étagère est encore vide.',
    shelfCreated: 'Étagère créée.', shelfCreateFailed: 'L’étagère n’a pas pu être créée. Vérifiez son nom et réessayez.', workAddedShelf: 'Œuvre ajoutée à l’étagère.', workAddShelfFailed: 'Cette œuvre n’a pas pu être ajoutée. Elle est peut-être déjà dans l’étagère.', workRemovedShelf: 'Œuvre retirée de l’étagère.', workRemoveShelfFailed: 'L’œuvre n’a pas pu être retirée. Réessayez.',
    creatorSection: 'POUR LES CRÉATEURS', creatorSpace: 'Votre espace créateur', loadingCreator: 'Chargement de votre espace…', creatorLoadError: 'L’espace créateur n’a pas pu être chargé.', creatorIntro: 'Présentez-vous et préparez vos histoires pour les lecteurs.', publicName: 'Nom public', biography: 'Biographie', createCreatorProfile: 'Créer mon profil créateur', creating: 'Création…', creatorProfileReady: 'Votre profil créateur est prêt. Vous pouvez préparer un premier brouillon.', creatorProfileFailed: 'Le profil n’a pas pu être créé. Vérifiez les champs et réessayez.',
    publicProfile: 'Profil public', draft: 'Brouillon', activity: 'Votre activité', salesUnavailable: 'Les chiffres de vente sont indisponibles. Vos œuvres restent accessibles.', publishedWorksCount: 'Œuvres publiées', confirmedSales: 'Ventes confirmées', buyingReaders: 'Lecteurs acheteurs', lifetimeRevenue: 'Revenus cumulés', pending: 'en attente', available: 'disponibles', afterFirstSales: 'Les ventes et revenus apparaîtront après les premiers achats.',
    noCreatorWorks: 'Aucune œuvre pour le moment. Préparez un premier chapitre ci-dessous.', prepareWork: 'Préparer une œuvre', title: 'Titre', genre: 'Genre', format: 'Format', languageLabel: 'Langue', basePrice: 'Prix principal (XOF)', optionalRegionalPrices: 'Prix régionaux facultatifs', enterCurrencyAmounts: 'Entrez un montant par devise. Aucune conversion automatique n’est appliquée.', amount: 'Montant', pageTransition: 'Transition des planches', noEffect: 'Aucun effet', gentleFade: 'Fondu léger', gentleSlide: 'Glissement léger', motionPreference: 'Le lecteur peut désactiver les effets. Les préférences de mouvement réduit du système sont respectées.',
    openPreorders: 'Ouvrir les précommandes pendant la préparation', preorderInfoCreator: 'L’œuvre et son résumé seront visibles. Les pages restent privées jusqu’à sa publication. La précommande est simulée et ne déclenche aucun débit réel.', summary: 'Résumé', firstChapterPages: 'Pages du premier chapitre', chooseImagesOrPdf: 'Choisissez des images ou un PDF. Le PDF est converti en planches WebP dans votre navigateur; 80 pages maximum, 50 Mo par PDF, 15 Mo par page et 80 Mo au total. Les trois premières pages sont proposées en aperçu gratuit.',
    createDraft: 'Créer le brouillon', saveDraft: 'Enregistrer le brouillon', addingChapter: 'Ajouter un chapitre', chapterTitle: 'Titre du chapitre', chapterPlaceholder: 'Ex. Le marché des vents', fullFreeChapter: 'Rendre ce chapitre entièrement gratuit', chapterBasePrice: 'Prix de base du chapitre (XOF)', independentCurrencyPrices: 'Prix indépendants par devise, sans conversion automatique.', chapterPages: 'Pages du chapitre', imagesOrPdf: 'Images ou PDF converti en planches WebP sur cet appareil; 80 pages maximum, 50 Mo par PDF et 80 Mo de pages au total.',
    workCreated: 'Brouillon créé avec ses pages. Vous pouvez le publier après vérification.', workCreateFailed: 'Le brouillon n’a pas pu être créé. Vérifiez les pages (80 maximum, 15 Mo chacune et 80 Mo au total) puis réessayez.', chapterSaved: 'enregistré comme brouillon. Vérifiez ses pages avant de le publier.', chapterSaveFailed: 'Le chapitre n’a pas pu être enregistré. Vérifiez le titre et les images puis réessayez.',
    purchasedReading: 'LECTURE ACHETÉE', passReading: 'LECTURE PASS', chapter: 'Chapitre', offlineInfo: 'Chapitre déchiffré sur cet appareil. La progression hors ligne est enregistrée localement.',
    purchasedInfo: 'Lecture débloquée pour votre compte. Le lien de page expire rapidement.', passInfo: 'Accès temporaire inclus dans votre Pass actif. Le lien de page expire rapidement.', readMode: 'Mode de lecture', verticalScroll: 'Défilement vertical', dataSaving: 'Économie de données · une page à la fois', textSize: 'Taille du texte', normalText: 'Taille normale', largerText: 'Texte agrandi', largestText: 'Texte très agrandi', creatorEffects: 'Effets de lecture du créateur',
    previewError: 'Impossible de charger l’aperçu. Le contenu réservé reste inaccessible.', demoPanelOne: 'Dans une ville où les histoires dorment sous la poussière…', demoPanelTwo: '« Tu entends ? Le vieux baobab raconte encore. »', demoPanelThree: 'Alors, j’ai ouvert le livre.',
    offlineReading: 'LECTURE HORS LIGNE', demoPreview: 'APERÇU DE DÉMONSTRATION · 3 PLANCHES', purchaseConfirmed: 'ACHAT CONFIRMÉ', passActive: 'PASS ACTIF', preview: 'APERÇU', pagesCount: 'PLANCHES', previousPage: 'Page précédente', nextPage: 'Page suivante',
  },
  en: {
    navDiscover: 'Discover', navCreators: 'Creators', navPass: 'Selections',
    skipToContent: 'Skip to main content', openMenu: 'Open menu', closeMenu: 'Close menu',
    eyebrow: 'STORIES FROM HERE GO FAR', hero: 'Worlds to open.\nVoices to bring to life.',
    intro: 'Manga, comics and webtoons imagined by African creators. Read a preview, find your next story and keep every purchase in your library.',
    explore: 'Explore stories', latest: 'Fresh from the creators',
    latestSub: 'New worlds, shared straight from their creators.', seeAll: 'Explore all',
    pick: 'Worth discovering', pickSub: 'A few stories to get you started.',
    makers: 'Stories, creators, room for everyone.',
    makersSub: 'Tchitchavi gives space to voices telling stories across Africa and its diaspora.',
    become: 'Browse the stories', quote: 'Every story opens a door. Choose the world you want to enter.',
    search: 'Title, creator, genre…', all: 'All stories', results: 'stories to explore',
    genres: 'All genres', formats: 'All formats', emptyTitle: 'We’re getting the next stories ready',
    emptyBody: 'Nothing matches this search. Change your filters or browse the full catalogue.',
    reset: 'Clear filters', retry: 'Try again', loading: 'Loading stories…',
    demo: 'Demo catalogue', demoLabel: 'DEMO', back: 'Back to catalogue',
    readPreview: 'Read free preview', from: 'From', pages: 'pages', chapters: 'chapters',
    by: 'By', about: 'About this story',
    readerPreview: 'Free preview', readerNote: 'This is a preview. Pages reserved for buyers remain protected.',
    previewEnd: 'End of preview', theme: 'Change theme', language: 'Change language',
    creatorsHeading: 'Meet the voices behind the stories', creatorsIntro: 'Discover the creators and the worlds they imagine.',
    creatorWorkSingular: 'story in the catalogue', creatorWorksCount: 'stories in the catalogue',
    resultSingular: 'story to explore',
    toplineLeft: 'Stories that reflect us.', toplineRight: 'An open stage for African storytelling',
    seeLatest: 'See latest releases', heroNote: 'For readers. For the people who tell the stories.',
    heroCaptionLine1: 'Stories without', heroCaptionLine2: 'borders', heroDemoCounter: 'Demo stories',
    heroDemoBadge: 'DEMO CATALOGUE', heroSideLabel: 'A NEW PAGE OPENS',
    introStripText: 'A dedicated space for manga, comics and webtoons from Africa and its diaspora.', introStripLink: 'Our catalogue',
    catalogKicker: 'THE CATALOGUE', catalogFootNote: 'Every story carries its creator’s signature.',
    spiritIndex: 'THE TCHITCHAVI SPIRIT',
    selectionDemoKicker: 'DEMO SELECTION', selectionLiveKicker: 'TCHITCHAVI SELECTION',
    signupKicker: 'TCHITCHAVI IS ALSO YOURS', signupBody: 'Your next favourite stories may already be taking shape.', signupCta: 'Explore the stories',
    notFoundKicker: '404 · PAGE NOT FOUND',
    pageWord: 'Page',
    loadingPreorders: 'Loading pre-orders…',
    footer: 'African stories deserve their own space.',
    footerNote: 'An independent platform for readers and creators.',
    footerExplore: 'EXPLORE', footerAllWorks: 'All stories', footerGenres: 'Browse by genre', footerApproach: 'Creators',
    footerTrust: 'INFORMATION', footerTerms: 'Terms of use', footerRefunds: 'Purchases and refunds', footerPrivacy: 'Data and privacy', footerCookies: 'Cookies and local storage', footerContent: 'Content rules', footerCopyright: 'Copyright', footerCreator: 'Creator information',
    footerOperator: 'Operator identity and contact details must be added before launch.',
    network: 'The catalogue could not be loaded.',
    notFoundTitle: 'This page can’t be found.', notFoundBody: 'The address may be incorrect or this page may have moved. Search for a story or continue exploring.',
    notFoundSearch: 'Search for a story', notFoundSearchAction: 'Search', notFoundHome: 'Back to home',
    account: 'My account', signIn: 'Sign in', home: 'Home', discoveryKicker: 'THE TCHITCHAVI LIBRARY', discoveryIntro: 'Original stories imagined by African creators.',
    searchWork: 'Search for a story', languageFilter: 'Filter by language', allLanguages: 'All languages', countryFilter: 'Filter by country', allCountries: 'All countries',
    priceFilter: 'Filter by price', allPrices: 'All prices', free: 'Free', under1500: 'Under 1,500 XOF', from1500to2500: '1,500 to 2,500 XOF', over2500: 'Over 2,500 XOF', sortWorks: 'Sort stories', popular: 'Popular', newest: 'Newest', priceLow: 'Price: low to high', priceHigh: 'Price: high to low',
    demoWorks: 'Demo stories', publishedWorks: 'Published stories', clearFilters: 'Clear filters', currency: 'Currency', noPrice: 'Price unavailable', originalStory: 'Original story',
    buyPack: 'Buy bundle', simulation: 'Simulating…', preorder: 'Pre-order (simulation)', testPurchase: 'Test simulated purchase', favorites: 'In my favourites', addFavorite: 'Add to favourites', wait: 'Please wait…',
    community: 'COMMUNITY', conversation: 'The conversation', conversationIntro: 'Share your thoughts about this story with respect.', demoComments: 'Demo comments do not represent real readers. Comments will be available with a connected catalogue.',
    loadingComments: 'Loading comments…', commentsError: 'Comments could not be loaded.', noComments: 'No comments yet. Start the conversation.', yourComment: 'Your comment', commentPlaceholder: 'Keep it kind and respectful…', publish: 'Post',
    creatorProfileHeading: 'CREATOR PROFILE', creatorDemoFlag: 'FICTIONAL PROFILE · DEMO', followCreator: 'Follow', followingCreator: 'Following', creatorBack: 'Back to story', creatorBackGeneric: 'Back', creatorBioLoading: 'Loading creator biography…', creatorBioFailed: 'Could not load the biography. The stories are still available.', creatorCatalogKicker: 'THEIR CATALOGUE', creatorStoriesHeading: 'Stories by',
    creatorProfileLink: 'BY · VIEW CREATOR PROFILE', preorderInfo: 'No real charge is made. Pages stay private until publication; the simulated pre-order adds this story to your library when it is released.',
    purchaseInfo: 'No real charge is made in demo mode (simulation enabled in Supabase). Planned payment methods for Benin and West Africa (CFA franc zone): MTN MoMo, Moov Money, Celtiis Cash, Wave, Orange Money and cards.',
    paymentChannelsLabel: 'Planned methods (Benin & West Africa · XOF): MTN MoMo · Moov Money · Celtiis Cash · Wave · Orange Money · Visa / Mastercard',
    passEligibility: 'This story is part of the Pass library.', passLink: 'View the Pass', chooseChapter: 'Choose a chapter', loadChapters: 'Loading published chapters…', chapterPrice: 'Chapter price: ',
    noChapterPrice: 'No price is set for this chapter in this currency.', noPublishedChapters: 'No chapters have been published yet.', simulationNoCharge: 'No real charge is made in simulation mode.', buyChapter: 'Buy this chapter', offlineDownload: 'Download for offline reading',
    forgotHeading: 'Recover your account.', signupHeading: 'Create a reader account.', signinHeading: 'Find your stories again.', resetHeading: 'Choose a new password.',
    resetIntro: 'Use at least eight characters. After saving, you can sign in with this password.', forgotIntro: 'A secure link will be sent to the email address on your account.', signinIntro: 'Sign in to find your purchases and reading progress.',
    noBackendIntro: 'Account creation will be available when the Supabase project is configured.', noBackendMessage: 'Accounts are unavailable in the local demo. The demo catalogue and previews are still available.',
    displayName: 'Display name', emailAddress: 'Email address', password: 'Password', newPassword: 'New password', savePassword: 'Save new password', save: 'Saving…',
    sendReset: 'Send recovery link', createAccount: 'Create account', forgotPassword: 'Forgot your password?', alreadyAccount: 'Already have an account? Sign in.', noAccount: 'New here? Create an account.',
    resetSent: 'If an account exists for this address, a recovery link has been sent. Check your inbox.', passwordUpdated: 'Your password has been changed. You can now sign in again.', accountConfirmed: 'Account created. Check your email to confirm your address before signing in.', accountReady: 'Your account is ready.', signedIn: 'You are signed in.',
    signInFailed: 'Could not sign in. Check your email and password, then try again.', forgotFailed: 'Could not send the recovery request. Check the email address and try again.', resetFailed: 'Could not save the new password. Make sure it has at least eight characters.', signupFailed: 'Could not create the account. Check the fields or try again later.',
    accountEyebrow: 'TCHITCHAVI · YOUR SPACE', welcomeBack: 'Welcome back.', connectedWith: 'Signed in as', purchasesBelong: 'Your purchases are linked to this account.', libraryHeading: 'My library', loadingLibrary: 'Loading your library…', libraryLoadError: 'Could not load your reader space. Reopen your account to try again.', emptyLibrary: 'Your library is empty for now. Purchased stories will appear here.',
    resumeReading: 'Continue reading', openWork: 'Open story', pageProgress: 'Progress · page', preorders: 'My pre-orders', noPreorders: 'No pre-orders yet. Stories available for pre-order appear in Discover.', preorderFulfilled: 'Published · added to your library', preorderProcessing: 'In progress · pages remain private', preorderStatus: 'Status:', simulatedNoCharge: 'simulated · no charge',
    favouritesHeading: 'My favourites', loadingFavourites: 'Loading favourites…', fromLabel: 'By', removeFavourite: 'Remove favourite', emptyFavourites: 'No favourites yet. Save a story from its page.', shelvesHeading: 'My shelves', newShelfName: 'New shelf name', shelfPlaceholder: 'To read, my favourites…', create: 'Create', saving: 'Saving…', addWorkToShelf: 'Add a story to a shelf', chooseShelf: 'Choose a shelf', chooseWork: 'Choose a story', addToShelf: 'Add to shelf', makePrivate: 'Make private', shareList: 'Share list', openPublicPage: 'Open public page', shelfVisible: 'Anyone with its link can view this list.', remove: 'Remove', emptyShelf: 'This shelf is empty for now.',
    shelfCreated: 'Shelf created.', shelfCreateFailed: 'Could not create the shelf. Check its name and try again.', workAddedShelf: 'Story added to shelf.', workAddShelfFailed: 'Could not add this story. It may already be on the shelf.', workRemovedShelf: 'Story removed from shelf.', workRemoveShelfFailed: 'Could not remove the story. Try again.',
    creatorSection: 'FOR CREATORS', creatorSpace: 'Your creator space', loadingCreator: 'Loading your creator space…', creatorLoadError: 'Could not load the creator space.', creatorIntro: 'Introduce yourself and prepare your stories for readers.', publicName: 'Public name', biography: 'Biography', createCreatorProfile: 'Create my creator profile', creating: 'Creating…', creatorProfileReady: 'Your creator profile is ready. You can prepare your first draft.', creatorProfileFailed: 'Could not create the profile. Check the fields and try again.',
    publicProfile: 'Public profile', draft: 'Draft', activity: 'Your activity', salesUnavailable: 'Sales figures are unavailable. Your stories are still accessible.', publishedWorksCount: 'Published stories', confirmedSales: 'Confirmed sales', buyingReaders: 'Purchasing readers', lifetimeRevenue: 'Lifetime revenue', pending: 'pending', available: 'available', afterFirstSales: 'Sales and earnings will appear after the first purchases.',
    noCreatorWorks: 'No stories yet. Prepare your first chapter below.', prepareWork: 'Prepare a story', title: 'Title', genre: 'Genre', format: 'Format', languageLabel: 'Language', basePrice: 'Base price (XOF)', optionalRegionalPrices: 'Optional regional prices', enterCurrencyAmounts: 'Enter an amount for each currency. No automatic conversion is applied.', amount: 'Amount', pageTransition: 'Page transition', noEffect: 'None', gentleFade: 'Gentle fade', gentleSlide: 'Gentle slide', motionPreference: 'Readers can turn effects off. System reduced-motion preferences are respected.',
    openPreorders: 'Open pre-orders while preparing the story', preorderInfoCreator: 'The story and summary will be visible. Pages remain private until publication. Pre-orders are simulated and no real charge is made.', summary: 'Summary', firstChapterPages: 'First chapter pages', chooseImagesOrPdf: 'Choose images or a PDF. PDFs are converted to WebP pages in your browser; up to 80 pages, 50 MB per PDF, 15 MB per page and 80 MB total. The first three pages are offered as a free preview.',
    createDraft: 'Create draft', saveDraft: 'Save draft', addingChapter: 'Add a chapter', chapterTitle: 'Chapter title', chapterPlaceholder: 'e.g. The market of winds', fullFreeChapter: 'Make this entire chapter free', chapterBasePrice: 'Chapter base price (XOF)', independentCurrencyPrices: 'Independent prices by currency; no automatic conversion.', chapterPages: 'Chapter pages', imagesOrPdf: 'Images or a PDF converted to WebP pages on this device; up to 80 pages, 50 MB per PDF and 80 MB total page data.',
    workCreated: 'Draft created with its pages. Review it before publishing.', workCreateFailed: 'Could not create the draft. Check the pages (up to 80, 15 MB each and 80 MB total) and try again.', chapterSaved: 'saved as a draft. Review its pages before publishing.', chapterSaveFailed: 'Could not save the chapter. Check its title and images, then try again.',
    purchasedReading: 'PURCHASED READING', passReading: 'PASS READING', chapter: 'Chapter', offlineInfo: 'Chapter decrypted on this device. Offline progress is saved locally.',
    purchasedInfo: 'Reading unlocked for your account. Page links expire soon.', passInfo: 'Temporary access included with your active Pass. Page links expire soon.', readMode: 'Reading mode', verticalScroll: 'Vertical scrolling', dataSaving: 'Save data · one page at a time', textSize: 'Text size', normalText: 'Normal size', largerText: 'Larger text', largestText: 'Largest text', creatorEffects: 'Creator reading effects',
    previewError: 'Could not load the preview. Reserved content remains protected.', demoPanelOne: 'In a city where stories sleep beneath the dust…', demoPanelTwo: '“Can you hear it? The old baobab is telling stories again.”', demoPanelThree: 'So I opened the book.',
    offlineReading: 'OFFLINE READING', demoPreview: 'DEMO PREVIEW · 3 PAGES', purchaseConfirmed: 'PURCHASE CONFIRMED', passActive: 'PASS ACTIVE', preview: 'PREVIEW', pagesCount: 'PAGES', previousPage: 'Previous page', nextPage: 'Next page',
  },
}

const genres = ['Fantasy', 'Aventure', 'Science-fiction', 'Action', 'Romance', 'Mythes & contes', 'Humour']
const formats = ['Manga', 'BD', 'Comics', 'Webtoon']
const genreLabels: Record<Language, Record<string, string>> = {
  fr: { Fantasy: 'Fantasy', Aventure: 'Aventure', 'Science-fiction': 'Science-fiction', Action: 'Action', Romance: 'Romance', 'Mythes & contes': 'Mythes & contes', Humour: 'Humour' },
  en: { Fantasy: 'Fantasy', Aventure: 'Adventure', 'Science-fiction': 'Science fiction', Action: 'Action', Romance: 'Romance', 'Mythes & contes': 'Myths & folktales', Humour: 'Humour' },
}
const formatLabels: Record<Language, Record<string, string>> = {
  fr: { Manga: 'Manga', BD: 'BD', Comics: 'Comics', Webtoon: 'Webtoon' },
  en: { Manga: 'Manga', BD: 'Graphic novel', Comics: 'Comics', Webtoon: 'Webtoon' },
}
const countryLabels: Record<Language, Record<string, string>> = {
  fr: {},
  en: { 'Bénin': 'Benin', 'Sénégal': 'Senegal', 'Côte d’Ivoire': 'Côte d’Ivoire', 'Burkina Faso': 'Burkina Faso', 'Guinée': 'Guinea', 'Niger': 'Niger', 'Ghana': 'Ghana', 'Nigeria': 'Nigeria', 'Mali': 'Mali', 'Togo': 'Togo' },
}

function Cover({ work, className = '', hideFormat = false, artOnly = false }: { work: Work; className?: string; hideFormat?: boolean; artOnly?: boolean }) {
  return (
    <div className={'cover-art cover-' + work.art + ' ' + className} role="img" aria-label={work.title + ' — ' + work.creator}>
      <span className="cover-orbit" aria-hidden="true" />
      <span className="cover-sun" aria-hidden="true" />
      <span className="cover-mark" aria-hidden="true">{work.mark}</span>
      {!artOnly && <>
        <span className="cover-title">{work.title}</span>
        <span className="cover-byline">{work.creator}</span>
        {!hideFormat && <span className="cover-kind">{work.format}</span>}
      </>}
    </div>
  )
}

function WorkCard({ work, language, onOpen }: { work: Work; language: Language; onOpen: (work: Work) => void }) {
  return (
    <a className="work-card" href={workPath(work)} onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      onOpen(work)
    }} aria-label={language === 'fr' ? 'Voir ' + work.title + ', par ' + work.creator : 'View ' + work.title + ' by ' + work.creator}>
      <span className="card-cover-wrap">
        <Cover work={work} className="card-cover" hideFormat />
        {work.is_demo && <span className="demo-stamp">{copy[language].demoLabel}</span>}
        {work.pass_eligible && <span className="pass-badge">PASS</span>}
        {work.preorder_open && <span className="pass-badge">{language === 'fr' ? 'PRÉCOMMANDE' : 'PRE-ORDER'}</span>}
        <span className="card-format">{formatLabels[language][work.format] ?? work.format}</span>
      </span>
      <span className="work-card-info">
        <span className="work-card-title">{work.title}</span>
        <span className="work-card-creator">{work.creator} <span aria-hidden="true">·</span> {countryLabels[language][work.country] ?? work.country}</span>
        <span className="work-card-bottom"><span>{genreLabels[language][work.genre] ?? work.genre}</span><span className="work-price">{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(work.price)}</span></span>
      </span>
    </a>
  )
}

function workSlug(title: string) {
  return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function workPath(work: Work) {
  return '/oeuvre/' + workSlug(work.title) + '/' + work.id
}

const trustPaths: Record<TrustTopic, string> = {
  terms: '/conditions', refunds: '/remboursements', privacy: '/confidentialite',
  cookies: '/cookies', content: '/regles-contenu', copyright: '/droits-auteur', creator: '/createurs',
}
const trustFooterLabels: Record<TrustTopic, 'footerTerms' | 'footerRefunds' | 'footerPrivacy' | 'footerCookies' | 'footerContent' | 'footerCopyright' | 'footerCreator'> = {
  terms: 'footerTerms', refunds: 'footerRefunds', privacy: 'footerPrivacy', cookies: 'footerCookies',
  content: 'footerContent', copyright: 'footerCopyright', creator: 'footerCreator',
}

function trustTopicForPath(pathname: string): TrustTopic | null {
  return (Object.entries(trustPaths) as [TrustTopic, string][]).find(([, path]) => path === pathname)?.[0] ?? null
}

function followInternalLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate()
}

function workRoute(pathname: string) {
  const parts = pathname.split('/').filter(Boolean)
  const isCatalogId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(parts[2] ?? '')
  const isLocalDemoId = /^demo-work-\d{2}$/i.test(parts[2] ?? '')
  if (parts.length !== 3 || parts[0] !== 'oeuvre' || (!isCatalogId && !isLocalDemoId)) return null
  return { slug: parts[1], id: parts[2] }
}

function App() {
  const pageBeforeSharedShelf = useRef<Page>('home')
  const creatorReturn = useRef<{ page: Page; url: string } | null>(null)
  const initialParams = new URLSearchParams(window.location.search)
  const initialSharedShelfId = initialParams.get('liste') ?? ''
  const initialReaderProfileHandle = initialParams.get('lecteur') ?? ''
  const initialCreatorName = initialParams.get('createur') ?? ''
  const initialPath = window.location.pathname
  const initialWorkRoute = initialSharedShelfId || initialReaderProfileHandle || initialCreatorName ? null : workRoute(initialPath)
  const initialWorkRouteId = initialWorkRoute?.id ?? ''
  const [initialWorkRouteResolved, setInitialWorkRouteResolved] = useState(!initialWorkRoute)
  const [routeWorkError, setRouteWorkError] = useState(false)
  const [page, setPage] = useState<Page>(initialSharedShelfId ? 'shared-shelf' : initialReaderProfileHandle ? 'reader-profile' : initialCreatorName ? 'creator' : initialPath === '/decouvrir' ? 'discover' : initialWorkRoute ? 'work' : trustTopicForPath(initialPath) ? 'trust' : initialPath === '/' || initialPath === '/index.html' ? 'home' : 'not-found')
  const [sharedShelfId, setSharedShelfId] = useState(initialSharedShelfId)
  const [readerProfileHandle, setReaderProfileHandle] = useState(initialReaderProfileHandle)
  const [sharedShelf, setSharedShelf] = useState<ReaderShelf | null>(null)
  const [loadedSharedShelfId, setLoadedSharedShelfId] = useState('')
  const [sharedShelfErrorId, setSharedShelfErrorId] = useState('')
  const sharedShelfBusy = Boolean(sharedShelfId && loadedSharedShelfId !== sharedShelfId)
  const sharedShelfError = Boolean(sharedShelfId && sharedShelfErrorId === sharedShelfId)
  const [trustTopic, setTrustTopic] = useState<TrustTopic>(() => trustTopicForPath(initialPath) ?? 'terms')
  const [language, setLanguage] = useState<Language>(() => {
    try { return window.localStorage.getItem('tchitchavi.language') === 'en' ? 'en' : 'fr' }
    catch { return 'fr' }
  })
  const [dark, setDark] = useState(() => {
    try { return window.localStorage.getItem('tchitchavi.theme') === 'dark' }
    catch { return false }
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [works, setWorks] = useState<Work[]>(demoWorks)
  const [catalogBundles, setCatalogBundles] = useState<CatalogBundle[]>([])
  const [bundleBusyId, setBundleBusyId] = useState('')
  const [bundleMessage, setBundleMessage] = useState('')
  const [selected, setSelected] = useState<Work>(() => demoWorks.find((work) => work.id === initialWorkRoute?.id) ?? demoWorks[0])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [format, setFormat] = useState('')
  const [country, setCountry] = useState('')
  const [workLanguage, setWorkLanguage] = useState('')
  const [priceBand, setPriceBand] = useState('')
  const [sort, setSort] = useState('newest')
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [previewPages, setPreviewPages] = useState<PreviewPage[]>([])
  const [readerTranslation, setReaderTranslation] = useState<string[]>([])
  const [previewAccess, setPreviewAccess] = useState<PreviewAccess>('preview')
  const [previewWatermarkId, setPreviewWatermarkId] = useState<string | null>(null)
  const [readerChapterTitle, setReaderChapterTitle] = useState('Chapitre 1')
  const [readerChapterNumber, setReaderChapterNumber] = useState(1)
  const [readerChapterId, setReaderChapterId] = useState<string | null>(null)
  const [availableChapters, setAvailableChapters] = useState<WorkChapter[]>([])
  const [chapterWorkId, setChapterWorkId] = useState('')
  const [chapterError, setChapterError] = useState(false)
  const [selectedChapterId, setSelectedChapterId] = useState('')
  const [previewState, setPreviewState] = useState<'demo' | 'loading' | 'ready' | 'error'>('demo')
  const [previewErrorMessage, setPreviewErrorMessage] = useState('')
  const [readerMode, setReaderMode] = useState<'vertical' | 'page'>('vertical')
  const [dataSaver, setDataSaver] = useState(() => {
    try { return window.localStorage.getItem('tchitchavi.reader-data-saver') === 'true' }
    catch { return false }
  })
  const [readerTextScale, setReaderTextScale] = useState(() => {
    try { const stored = Number(window.localStorage.getItem('tchitchavi.reader-text-scale')); return [1, 1.15, 1.3].includes(stored) ? stored : 1 }
    catch { return 1 }
  })
  const [readerEffectsEnabled, setReaderEffectsEnabled] = useState(() => {
    try { return window.localStorage.getItem('tchitchavi.reader-effects') !== 'false' }
    catch { return true }
  })
  const [readerPageNumber, setReaderPageNumber] = useState(1)
  const [offlineMode, setOfflineMode] = useState(false)
  const [offlineObjectUrls, setOfflineObjectUrls] = useState<string[]>([])
  const [offlineBusy, setOfflineBusy] = useState(false)
  const [offlineStatus, setOfflineStatus] = useState('')
  const [requestedReaderPage, setRequestedReaderPage] = useState(1)
  const [requestedReaderChapterId, setRequestedReaderChapterId] = useState('')
  const [progressMessage, setProgressMessage] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [profileRole, setProfileRole] = useState<'reader' | 'creator' | 'admin'>('reader')
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot' | 'reset_password'>('signin')
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [library, setLibrary] = useState<LibraryWork[]>([])
  const [readerPreorders, setReaderPreorders] = useState<ReaderPreorder[]>([])
  const [favoriteWorks, setFavoriteWorks] = useState<Work[]>([])
  const [readerShelves, setReaderShelves] = useState<ReaderShelf[]>([])
  const [newShelfName, setNewShelfName] = useState('')
  const [shelfTarget, setShelfTarget] = useState('')
  const [shelfWorkTarget, setShelfWorkTarget] = useState('')
  const [collectionBusy, setCollectionBusy] = useState(false)
  const [collectionMessage, setCollectionMessage] = useState('')
  const [libraryError, setLibraryError] = useState(false)
  const [libraryBusy, setLibraryBusy] = useState(false)
  const [creatorName, setCreatorName] = useState(initialCreatorName)
  const [creatorReturnPage, setCreatorReturnPage] = useState<Page | null>(null)
  const [publicCreator, setPublicCreator] = useState<Pick<CreatorAccount, 'display_name' | 'country' | 'biography'> | null>(null)
  const [publicCreatorLoading, setPublicCreatorLoading] = useState(false)
  const [publicCreatorError, setPublicCreatorError] = useState(false)
  const [creatorFollowed, setCreatorFollowed] = useState(false)
  const [creatorBusy, setCreatorBusy] = useState(false)
  const [creatorMessage, setCreatorMessage] = useState('')
  const [favorite, setFavoriteState] = useState(false)
  const [favoriteBusy, setFavoriteBusy] = useState(false)
  const [favoriteMessage, setFavoriteMessage] = useState('')
  const [workComments, setWorkComments] = useState<WorkComment[]>([])
  const [commentsBusy, setCommentsBusy] = useState(false)
  const [commentsError, setCommentsError] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentMessage, setCommentMessage] = useState('')
  const [myCreator, setMyCreator] = useState<CreatorAccount | null>(null)
  const [creatorWorkList, setCreatorWorkList] = useState<CreatorWorkSummary[]>([])
  const [creatorMetrics, setCreatorMetrics] = useState<CreatorDashboardMetrics | null>(null)
  const [creatorMetricsError, setCreatorMetricsError] = useState(false)
  const [creatorLoadState, setCreatorLoadState] = useState<'loading' | 'none' | 'ready' | 'error'>('loading')
  const [creatorFormName, setCreatorFormName] = useState('')
  const [creatorFormCountry, setCreatorFormCountry] = useState('')
  const [creatorFormBio, setCreatorFormBio] = useState('')
  const [creatorFormBusy, setCreatorFormBusy] = useState(false)
  const [creatorFormMessage, setCreatorFormMessage] = useState('')
  const [newWorkTitle, setNewWorkTitle] = useState('')
  const [newWorkGenre, setNewWorkGenre] = useState('Fantasy')
  const [newWorkFormat, setNewWorkFormat] = useState('Webtoon')
  const [newWorkLanguage, setNewWorkLanguage] = useState('Français')
  const [newWorkPrice, setNewWorkPrice] = useState(1500)
  const [newWorkPreorder, setNewWorkPreorder] = useState(false)
  const [newWorkReaderEffect, setNewWorkReaderEffect] = useState<'none' | 'fade' | 'slide'>('none')
  const [newWorkRegionalPrices, setNewWorkRegionalPrices] = useState<Record<string, string>>({ NGN: '', KES: '', EUR: '', USD: '' })
  const [newWorkDescription, setNewWorkDescription] = useState('')
  const [newWorkFiles, setNewWorkFiles] = useState<File[]>([])
  const [newWorkPagesBusy, setNewWorkPagesBusy] = useState(false)
  const [newWorkPagesMessage, setNewWorkPagesMessage] = useState('')
  const [newWorkBusy, setNewWorkBusy] = useState(false)
  const [newChapterWorkId, setNewChapterWorkId] = useState('')
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [newChapterIsPreview, setNewChapterIsPreview] = useState(false)
  const [newChapterPrice, setNewChapterPrice] = useState('500')
  const [newChapterRegionalPrices, setNewChapterRegionalPrices] = useState<Record<string, string>>({ NGN: '', KES: '', EUR: '', USD: '' })
  const [newChapterFiles, setNewChapterFiles] = useState<File[]>([])
  const [newChapterPagesBusy, setNewChapterPagesBusy] = useState(false)
  const [newChapterPagesMessage, setNewChapterPagesMessage] = useState('')
  const [purchaseCurrency, setPurchaseCurrency] = useState('XOF')
  const [workPrice, setWorkPrice] = useState<WorkPrice | null>({ amount: selected.price, currency: 'XOF' })
  const [chapterPriceResult, setChapterPriceResult] = useState<{ chapterId: string; currency: string; price: WorkPrice | null } | null>(null)
  const [priceBusy, setPriceBusy] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutMessage, setCheckoutMessage] = useState('')
  const t = copy[language]
  const showWorkDetails = page === 'work' && (!initialWorkRouteId || initialWorkRouteResolved) && !routeWorkError
  const selectedPriceChapter = availableChapters.find((chapter) => chapter.id === selectedChapterId)
  const chapterPriceMatchesSelection = chapterPriceResult?.chapterId === selectedChapterId && chapterPriceResult.currency === purchaseCurrency
  const chapterPrice = chapterPriceMatchesSelection ? chapterPriceResult.price : null
  const chapterPriceBusy = Boolean(selectedPriceChapter && !selectedPriceChapter.is_free_preview && usesSupabase && !chapterPriceMatchesSelection)

  useEffect(() => { document.documentElement.lang = language }, [language])
  useEffect(() => {
    if (page !== 'home' || !window.location.hash) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 0)
    return () => window.clearTimeout(timer)
  }, [page])
  useEffect(() => { try { window.localStorage.setItem('tchitchavi.language', language) } catch { /* Keep the language for this visit when storage is unavailable. */ } }, [language])
  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    try { window.localStorage.setItem('tchitchavi.theme', dark ? 'dark' : 'light') } catch { /* Keep the theme for this visit when storage is unavailable. */ }
  }, [dark])

  useEffect(() => {
    const isPublicCreator = page === 'creator' && publicCreator !== null
    const isPublicRoute = page === 'home' || page === 'discover' || page === 'work' || page === 'trust' || isPublicCreator
    const isShareableWork = page === 'work' && showWorkDetails
    const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL?.replace(/\/$/, '')
    const routePath = page === 'home' ? '/' : page === 'discover' ? '/decouvrir' : page === 'trust' ? trustPaths[trustTopic] : isShareableWork ? window.location.pathname : isPublicCreator ? '/?createur=' + encodeURIComponent(publicCreator.display_name) : ''
    const trustTitles: Record<Language, Record<TrustTopic, string>> = {
      fr: { terms: 'Conditions d’utilisation', refunds: 'Achats et remboursements', privacy: 'Données et confidentialité', cookies: 'Cookies et stockage local', content: 'Règles de contenu', copyright: 'Droits d’auteur', creator: 'Repères créateurs' },
      en: { terms: 'Terms of use', refunds: 'Purchases and refunds', privacy: 'Data and privacy', cookies: 'Cookies and local storage', content: 'Content rules', copyright: 'Copyright', creator: 'Creator information' },
    }
    const titles = {
      fr: {
        home: 'Tchitchavi — mangas, BD et comics africains',
        discover: 'Découvrir des histoires africaines — Tchitchavi',
        work: selected.title + ' — Tchitchavi',
        creator: (creatorName || 'Créateur') + ' — Créateur Tchitchavi',
        trust: trustTitles.fr[trustTopic] + ' — Tchitchavi',
        reader: 'Lecture : ' + selected.title + ' — Tchitchavi',
        'not-found': 'Page introuvable (404) — Tchitchavi',
        private: 'Votre espace — Tchitchavi',
      },
      en: {
        home: 'Tchitchavi — African manga, comics and stories',
        discover: 'Discover African stories — Tchitchavi',
        work: selected.title + ' — Tchitchavi',
        creator: (creatorName || 'Creator') + ' — Tchitchavi creator',
        trust: trustTitles.en[trustTopic] + ' — Tchitchavi',
        reader: 'Reading: ' + selected.title + ' — Tchitchavi',
        'not-found': 'Page not found (404) — Tchitchavi',
        private: 'Your space — Tchitchavi',
      },
    }
    const descriptions = {
      fr: {
        home: 'Découvrez des mangas, BD, comics et webtoons imaginés par des créateurs africains. Lisez un aperçu gratuit et gardez vos achats dans votre bibliothèque.',
        discover: 'Explorez les mangas, BD, comics et webtoons de créateurs africains. Filtrez par genre, format, langue, pays ou prix.',
        work: selected.description,
        creator: publicCreator?.biography ?? demoCreators.find((creator) => creator.name === creatorName)?.bio ?? 'Découvrez les histoires publiées par ' + creatorName + ' sur Tchitchavi.',
        trust: trustTitles.fr[trustTopic] + ' — informations et documents de travail du prototype Tchitchavi.',
        reader: 'Aperçu de lecture pour ' + selected.title + ' sur Tchitchavi.',
        'not-found': 'Cette page est introuvable sur Tchitchavi. Recherchez une œuvre ou revenez à l’accueil.',
        private: 'Tchitchavi, des histoires africaines à découvrir.',
      },
      en: {
        home: 'Discover manga, comics and webtoons imagined by African creators. Read a free preview and keep your purchases in your library.',
        discover: 'Explore manga, comics and webtoons by African creators. Filter by genre, format, language, country or price.',
        work: selected.description,
        creator: publicCreator?.biography ?? demoCreators.find((creator) => creator.name === creatorName)?.bioEn ?? 'Discover stories published by ' + creatorName + ' on Tchitchavi.',
        trust: trustTitles.en[trustTopic] + ' — working information documents for the Tchitchavi prototype.',
        reader: 'Reading preview for ' + selected.title + ' on Tchitchavi.',
        'not-found': 'This page could not be found on Tchitchavi. Search for a story or return home.',
        private: 'Tchitchavi, a home for African stories.',
      },
    }
    const key = page === 'home' ? 'home' : page === 'discover' ? 'discover' : isShareableWork ? 'work' : page === 'creator' ? 'creator' : page === 'trust' ? 'trust' : page === 'reader' ? 'reader' : page === 'not-found' ? 'not-found' : 'private'
    const title = titles[language][key]
    const description = descriptions[language][key]
    document.title = title
    const upsertMeta = (attribute: 'name' | 'property', metaKey: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${metaKey}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attribute, metaKey)
        document.head.append(element)
      }
      element.content = value
    }
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', isPublicRoute ? 'index,follow' : 'noindex,nofollow')
    upsertMeta('property', 'og:type', isShareableWork ? 'book' : 'website')
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:image', new URL('/icon-512.png', publicSiteUrl || window.location.origin).href)
    upsertMeta('name', 'twitter:card', 'summary')
    upsertMeta('name', 'twitter:title', title)
    upsertMeta('name', 'twitter:description', description)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (publicSiteUrl && routePath) {
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.append(canonical)
      }
      canonical.href = new URL(routePath, publicSiteUrl).href
      upsertMeta('property', 'og:url', canonical.href)
    } else {
      canonical?.remove()
      document.head.querySelector('meta[property="og:url"]')?.remove()
    }
  }, [language, page, selected, showWorkDetails, publicCreator, creatorName, trustTopic])

  useEffect(() => {
    const referralCode = new URLSearchParams(window.location.search).get('parrain')
    if (referralCode) { try { window.localStorage.setItem('tchitchavi.referral-code', referralCode) } catch { /* The URL can carry the code until the account is opened. */ } }
    if (!authClient) return
    void authClient.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: listener } = authClient.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') { setPasswordRecovery(true); setAuthMode('reset_password'); setPage('account') }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!usesSupabase) return
    let current = true
    void fetchPublicBundles().then((items) => { if (current) setCatalogBundles(items) })
      .catch(() => { if (current) setBundleMessage('Les packs ne peuvent pas être chargés pour le moment.') })
    return () => { current = false }
  }, [])

  useEffect(() => {
    if (!sharedShelfId) return
    let current = true
    void fetchPublicReaderShelf(sharedShelfId).then((shelf) => {
      if (current) { setSharedShelf(shelf); setSharedShelfErrorId(shelf ? '' : sharedShelfId); setLoadedSharedShelfId(sharedShelfId) }
    }).catch(() => { if (current) { setSharedShelfErrorId(sharedShelfId); setLoadedSharedShelfId(sharedShelfId) } })
    return () => { current = false }
  }, [sharedShelfId])

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const shelfId = params.get('liste') ?? ''
      const profileHandle = params.get('lecteur') ?? ''
      const creator = params.get('createur') ?? ''
      const route = workRoute(window.location.pathname)
      const trustRoute = trustTopicForPath(window.location.pathname)
      if (!creator) setCreatorReturnPage(null)
      if (shelfId) setLoadedSharedShelfId('')
      setSharedShelfId(shelfId)
      setReaderProfileHandle(profileHandle)
      if (shelfId) setPage('shared-shelf')
      else if (profileHandle) setPage('reader-profile')
      else if (creator) { if (creator !== creatorName) { setPublicCreator(null); setPublicCreatorError(false); setPublicCreatorLoading(usesSupabase) }; setCreatorName(creator); setPage('creator') }
      else if (route) {
        const found = works.find((work) => work.id === route.id)
        if (found) {
          setSelected(found)
          setRouteWorkError(false)
          setInitialWorkRouteResolved(true)
          setPage('work')
          const canonical = workPath(found)
          if (window.location.pathname !== canonical) { const url = new URL(window.location.href); url.pathname = canonical; window.history.replaceState({}, '', url) }
        } else if (loadState === 'ready') setPage('not-found')
        else { setRouteWorkError(loadState === 'error'); setInitialWorkRouteResolved(loadState === 'error'); setPage('work') }
      }
      else if (trustRoute) { setTrustTopic(trustRoute); setPage('trust') }
      else if (window.location.pathname === '/decouvrir') setPage('discover')
      else if (window.location.pathname === '/' || window.location.pathname === '/index.html') { setPage((current) => current === 'shared-shelf' || current === 'reader-profile' ? pageBeforeSharedShelf.current : 'home'); if (window.location.hash) window.setTimeout(() => document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth' }), 0) }
      else setPage('not-found')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [works, loadState, creatorName])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    void fetchProfileRole(user.id).then((role) => { if (!cancelled) setProfileRole(role) })
      .catch(() => { if (!cancelled) setProfileRole('reader') })
    return () => { cancelled = true }
  }, [user])

  useEffect(() => {
    if (!user || page !== 'account') return
    let cancelled = false
    void Promise.all([fetchLibrary(), fetchFavorites(), fetchReaderShelves(), fetchReaderPreorders()]).then(([entries, favorites, shelves, preorders]) => {
      if (!cancelled) { setLibrary(entries); setFavoriteWorks(favorites); setReaderShelves(shelves); setReaderPreorders(preorders) }
    }).catch(() => {
      if (!cancelled) setLibraryError(true)
    }).finally(() => { if (!cancelled) setLibraryBusy(false) })
    return () => { cancelled = true }
  }, [user, page])

  useEffect(() => {
    if (page !== 'work' || selected.is_demo || !usesSupabase) return
    let cancelled = false
    void fetchWorkChapters(selected.id).then((chapters) => {
      if (cancelled) return
      setAvailableChapters(chapters)
      setSelectedChapterId((current) => chapters.some((chapter) => chapter.id === current) ? current : chapters.some((chapter) => chapter.id === requestedReaderChapterId) ? requestedReaderChapterId : (chapters[0]?.id ?? ''))
      setChapterError(false)
      setChapterWorkId(selected.id)
    }).catch(() => {
      if (!cancelled) { setChapterError(true); setChapterWorkId(selected.id) }
    })
    return () => { cancelled = true }
  }, [page, selected, requestedReaderChapterId])

  useEffect(() => {
    if (!user || page !== 'account') return
    let cancelled = false
    void fetchMyCreator(user.id).then(async (creator) => {
      if (!creator) {
        if (!cancelled) { setMyCreator(null); setCreatorLoadState('none') }
        return
      }
      const [items, metrics] = await Promise.all([
        fetchMyWorks(creator.id),
        fetchCreatorDashboardMetrics().catch(() => null),
      ])
      if (!cancelled) { setMyCreator(creator); setCreatorWorkList(items); setCreatorMetrics(metrics); setCreatorMetricsError(!metrics); setCreatorLoadState('ready') }
    }).catch(() => { if (!cancelled) setCreatorLoadState('error') })
    return () => { cancelled = true }
  }, [user, page])

  useEffect(() => {
    if (!user || !authClient || page !== 'work' || selected.is_demo) return
    let cancelled = false
    void isFavorite(user.id, selected.id).then((value) => {
      if (!cancelled) setFavoriteState(value)
    }).catch(() => {
      if (!cancelled) setFavoriteMessage('Le statut du favori est indisponible.')
    })
    return () => { cancelled = true }
  }, [user, page, selected])

  useEffect(() => {
    if (page !== 'work' || !usesSupabase) return
    let cancelled = false
    void fetchWorkPrice(selected.id, purchaseCurrency, selected.price).then((price) => {
      if (!cancelled) setWorkPrice(price)
    }).catch(() => { if (!cancelled) setWorkPrice(null) }).finally(() => {
      if (!cancelled) setPriceBusy(false)
    })
    return () => { cancelled = true }
  }, [page, selected, purchaseCurrency])

  useEffect(() => {
    const chapter = availableChapters.find((item) => item.id === selectedChapterId)
    if (!chapter || chapter.is_free_preview || !usesSupabase) return
    let cancelled = false
    void fetchChapterPrice(chapter.id, purchaseCurrency).then((price) => {
      if (!cancelled) setChapterPriceResult({ chapterId: chapter.id, currency: purchaseCurrency, price })
    }).catch(() => {
      if (!cancelled) setChapterPriceResult({ chapterId: chapter.id, currency: purchaseCurrency, price: null })
    })
    return () => { cancelled = true }
  }, [availableChapters, selectedChapterId, purchaseCurrency])

  useEffect(() => {
    if (!user || !authClient || page !== 'creator') return
    let cancelled = false
    void isFollowingCreator(user.id, creatorName).then((value) => {
      if (!cancelled) setCreatorFollowed(value)
    }).catch(() => {
      if (!cancelled) setCreatorMessage(language === 'fr' ? 'Le statut du suivi est indisponible.' : 'Follow status is unavailable.')
    })
    return () => { cancelled = true }
  }, [user, page, creatorName, language])

  useEffect(() => {
    if (!usesSupabase || page !== 'creator') return
    let cancelled = false
    void fetchPublicCreator(creatorName).then((creator) => {
      if (!cancelled) setPublicCreator(creator)
    }).catch(() => {
      if (!cancelled) setPublicCreatorError(true)
    }).finally(() => {
      if (!cancelled) setPublicCreatorLoading(false)
    })
    return () => { cancelled = true }
  }, [page, creatorName])

  useEffect(() => {
    if (!usesSupabase || page !== 'work' || selected.is_demo) return
    let cancelled = false
    void fetchWorkComments(selected.id).then((items) => {
      if (!cancelled) setWorkComments(items)
    }).catch(() => {
      if (!cancelled) setCommentsError(true)
    }).finally(() => { if (!cancelled) setCommentsBusy(false) })
    return () => { cancelled = true }
  }, [page, selected])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadState('loading')
      try {
        const catalog = await fetchWorks()
        if (!cancelled) {
          setWorks(catalog)
          setLoadState('ready')
          if (initialWorkRouteId) {
            const found = catalog.find((work) => work.id === initialWorkRouteId)
            setInitialWorkRouteResolved(true)
            if (found) {
              setSelected(found)
              setRouteWorkError(false)
              setPage('work')
              const canonical = workPath(found)
              if (window.location.pathname !== canonical) { const url = new URL(window.location.href); url.pathname = canonical; window.history.replaceState({}, '', url) }
            } else setPage('not-found')
          }
        }
      } catch {
        if (!cancelled) {
          setLoadState('error')
          if (initialWorkRouteId) { setInitialWorkRouteResolved(true); setRouteWorkError(true); setPage('work') }
        }
      }
    }
    void load()
    return () => { cancelled = true }
  }, [initialWorkRouteId])

  const filtered = useMemo(() => works.filter((work) => {
    const text = (work.title + ' ' + work.creator + ' ' + work.genre + ' ' + work.country).toLocaleLowerCase()
    const languageMatches = !workLanguage || work.language.toLowerCase().includes(workLanguage.toLowerCase())
    const priceMatches = !priceBand || (priceBand === 'free' ? work.price === 0 : priceBand === 'under-1500' ? work.price > 0 && work.price < 1500 : priceBand === '1500-2500' ? work.price >= 1500 && work.price <= 2500 : work.price > 2500)
    return text.includes(query.toLocaleLowerCase()) && (!genre || work.genre === genre) && (!format || work.format === format) && (!country || work.country === country) && languageMatches && priceMatches
  }).sort((a, b) => sort === 'popular' ? (a.popularityRank ?? Number.MAX_SAFE_INTEGER) - (b.popularityRank ?? Number.MAX_SAFE_INTEGER) : sort === 'price-low' ? a.price - b.price : sort === 'price-high' ? b.price - a.price : 0), [works, query, genre, format, country, workLanguage, priceBand, sort])
  const countries = useMemo(() => Array.from(new Set(works.map((work) => work.country))).sort(), [works])
  const isDemoCatalog = works.length > 0 && works.every((work) => work.is_demo)
  const curatedWorks = works.filter((work) => work.featured).slice(0, 3)
  const homeCreatorItems = useMemo(() => {
    if (works.length > 0 && works.every((work) => work.is_demo)) return demoCreators.map((creator) => ({ name: creator.name, country: creator.country, bio: language === 'en' ? creator.bioEn : creator.bio, count: works.filter((work) => work.creator === creator.name).length }))
    const creators = new Map<string, { name: string; country: string; bio: string; count: number }>()
    for (const work of works.filter((entry) => !entry.is_demo)) {
      const existing = creators.get(work.creator)
      if (existing) existing.count += 1
      else creators.set(work.creator, { name: work.creator, country: work.country, bio: '', count: 1 })
    }
    return [...creators.values()]
  }, [works, language])

  const clearSharedShelfRoute = () => {
    setSharedShelfId('')
    setReaderProfileHandle('')
    setLoadedSharedShelfId('')
    const url = new URL(window.location.href)
    if (url.searchParams.has('liste')) { url.searchParams.delete('liste'); window.history.replaceState({}, '', url) }
    if (url.searchParams.has('lecteur')) { url.searchParams.delete('lecteur'); window.history.replaceState({}, '', url) }
    if (url.searchParams.has('createur')) { url.searchParams.delete('createur'); window.history.replaceState({}, '', url) }
  }
  const openSharedShelf = (shelfId: string) => {
    pageBeforeSharedShelf.current = page
    const url = new URL(window.location.href)
    url.searchParams.delete('lecteur')
    url.searchParams.set('liste', shelfId)
    window.history.pushState({}, '', url)
    setReaderProfileHandle(''); setLoadedSharedShelfId(''); setSharedShelfId(shelfId); setPage('shared-shelf'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const openReaderPublicProfile = (handle: string) => {
    pageBeforeSharedShelf.current = page === 'reader-profile' || page === 'shared-shelf' ? 'account' : page
    const url = new URL(window.location.href)
    url.searchParams.delete('liste'); url.searchParams.set('lecteur', handle)
    window.history.pushState({}, '', url)
    setSharedShelfId(''); setReaderProfileHandle(handle); setPage('reader-profile'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const openWork = (work: Work, resumePage = 1, resumeChapterId = '') => {
    clearSharedShelfRoute()
    const nextPath = workPath(work)
    if (window.location.pathname !== nextPath) { const url = new URL(window.location.href); url.pathname = nextPath; window.history.pushState({}, '', url) }
    setRouteWorkError(false)
    setInitialWorkRouteResolved(true)
    setSelected(work); setRequestedReaderPage(resumePage); setRequestedReaderChapterId(resumeChapterId); setSelectedChapterId(''); setPurchaseCurrency('XOF'); setWorkPrice({ amount: work.price, currency: 'XOF' }); setPriceBusy(usesSupabase); setCheckoutMessage(''); setFavoriteState(false); setFavoriteMessage(''); setWorkComments([]); setCommentMessage(''); setCommentsBusy(usesSupabase && !work.is_demo); setCommentsError(false); setPage('work'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const toggleFavorite = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour enregistrer cette œuvre dans vos favoris.'); return }
    if (!authClient || selected.is_demo) { setFavoriteMessage('Les favoris sont disponibles pour les œuvres d’un catalogue Supabase connecté.'); return }
    setFavoriteBusy(true); setFavoriteMessage('')
    try {
      await setFavorite(user.id, selected.id, !favorite)
      setFavoriteState(!favorite)
      setFavoriteMessage(!favorite ? 'Œuvre ajoutée à vos favoris.' : 'Œuvre retirée de vos favoris.')
    } catch { setFavoriteMessage('Le favori n’a pas pu être mis à jour. Réessayez.') }
    finally { setFavoriteBusy(false) }
  }
  const startSimulatedPurchase = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour tester cet achat simulé.'); return }
    if (!usesSupabase || !workPrice) { setCheckoutMessage('Aucun prix disponible dans cette devise sur le catalogue connecté.'); return }
    setCheckoutBusy(true); setCheckoutMessage('')
    try {
      const result = await simulatePurchase(selected.id, purchaseCurrency)
      if (result.status === 'pending') {
        setCheckoutMessage(language === 'fr' ? 'Redirection vers la page de paiement sécurisée…' : 'Redirecting to the secure payment page…')
        window.location.assign(result.checkout_url)
        return
      }
      const creditNote = result.credit_applied ? ` Crédit de ${new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: result.currency }).format(result.credit_applied)} utilisé.` : ''
      setCheckoutMessage(result.already_owned ? 'Cette œuvre est déjà dans votre bibliothèque.' : (result.simulation_notice ? result.simulation_notice + ' ' : '') + 'L’œuvre a été ajoutée à votre bibliothèque.' + creditNote)
      setLibrary(await fetchLibrary())
    } catch (error) { setCheckoutMessage((error instanceof Error ? error.message : 'Le paiement simulé n’a pas abouti.') + ' Aucun débit réel n’a été effectué.') }
    finally { setCheckoutBusy(false) }
  }
  const buyBundle = async (bundle: CatalogBundle) => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour acheter ce pack.'); return }
    setBundleBusyId(bundle.id); setBundleMessage('')
    try {
      const result = await simulateBundlePurchase(bundle.id)
      setBundleMessage(result.already_owned ? 'Ce pack est déjà enregistré.' : `Pack ajouté à votre bibliothèque : ${result.work_count} œuvres. Aucun débit réel n’a été effectué.`)
      setLibrary(await fetchLibrary())
    } catch (error) { setBundleMessage(error instanceof Error ? error.message : 'L’achat simulé du pack a échoué.') }
    finally { setBundleBusyId('') }
  }
  const startSimulatedPreorder = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour précommander cette œuvre.'); return }
    if (!usesSupabase || !workPrice) { setCheckoutMessage('Aucun prix disponible dans cette devise sur le catalogue connecté.'); return }
    setCheckoutBusy(true); setCheckoutMessage('')
    try {
      const result = await simulatePreorder(selected.id, purchaseCurrency)
      setCheckoutMessage(result.already_reserved ? 'Cette précommande est déjà enregistrée.' : 'Précommande enregistrée. Aucun débit réel n’a été effectué. Vous retrouverez l’œuvre dans votre bibliothèque à sa publication.')
    } catch (error) { setCheckoutMessage((error instanceof Error ? error.message : 'La précommande simulée n’a pas abouti.') + ' Aucun débit réel n’a été effectué.') }
    finally { setCheckoutBusy(false) }
  }
  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour participer à la conversation.'); return }
    if (!usesSupabase || selected.is_demo) { setCommentMessage('La conversation est disponible sur les œuvres d’un catalogue Supabase connecté.'); return }
    setCommentsBusy(true); setCommentMessage('')
    try {
      await addWorkComment(user.id, selected.id, commentDraft)
      setCommentDraft('')
      setWorkComments(await fetchWorkComments(selected.id))
      setCommentMessage('Votre commentaire a été publié.')
    } catch { setCommentMessage('Le commentaire n’a pas pu être publié. Vérifiez le texte puis réessayez.') }
    finally { setCommentsBusy(false) }
  }
  const openCreator = async (name: string) => {
    creatorReturn.current = { page, url: window.location.pathname + window.location.search + window.location.hash }
    setCreatorReturnPage(page)
    clearSharedShelfRoute()
    const url = new URL(window.location.href)
    url.pathname = '/'
    url.searchParams.set('createur', name)
    window.history.pushState({ creatorReturn: creatorReturn.current.url }, '', url)
    if (name !== creatorName) { setPublicCreator(null); setPublicCreatorError(false); setPublicCreatorLoading(usesSupabase) }
    setCreatorName(name); setCreatorMessage(''); setPage('creator'); window.scrollTo({ top: 0, behavior: 'smooth' })
    setCreatorFollowed(false)
  }
  const goBackFromCreator = () => {
    if (creatorReturn.current) { creatorReturn.current = null; setCreatorReturnPage(null); window.history.back(); return }
    goHome()
  }
  const changePurchaseCurrency = (currency: string) => {
    setPurchaseCurrency(currency)
    setPriceBusy(usesSupabase)
    if (!usesSupabase) setWorkPrice(currency === 'XOF' ? { amount: selected.price, currency: 'XOF' } : null)
  }
  const toggleCreatorFollow = async () => {
    if (!user) { openAccount(); setAuthMessage(language === 'fr' ? 'Connectez-vous pour suivre ce créateur.' : 'Sign in to follow this creator.'); return }
    setCreatorBusy(true); setCreatorMessage('')
    try {
      await setCreatorFollow(user.id, creatorName, !creatorFollowed)
      setCreatorFollowed(!creatorFollowed)
      setCreatorMessage(language === 'fr' ? (!creatorFollowed ? 'Créateur ajouté à vos abonnements.' : 'Créateur retiré de vos abonnements.') : (!creatorFollowed ? 'Creator added to your follows.' : 'Creator removed from your follows.'))
    } catch { setCreatorMessage(language === 'fr' ? 'Le suivi n’a pas pu être mis à jour. Réessayez.' : 'Could not update the follow. Try again.') }
    finally { setCreatorBusy(false) }
  }
  const goDiscover = () => { clearSharedShelfRoute(); if (window.location.pathname !== '/decouvrir' || window.location.hash) window.history.pushState({}, '', '/decouvrir'); setPage('discover'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const goDiscoverGenres = () => { clearSharedShelfRoute(); window.history.pushState({}, '', '/decouvrir#genre-filter'); setPage('discover'); setMenuOpen(false); window.requestAnimationFrame(() => { const el = document.getElementById('genre-filter'); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus() }) }
  const goHome = () => { clearSharedShelfRoute(); if (window.location.pathname !== '/' || window.location.hash) window.history.pushState({}, '', '/'); setPage('home'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const goHomeSection = (id: string) => { clearSharedShelfRoute(); window.history.pushState({}, '', '/#' + id); setPage('home'); setMenuOpen(false); window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })) }
  const openTrust = (topic: TrustTopic) => { clearSharedShelfRoute(); const nextPath = trustPaths[topic]; if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath); setTrustTopic(topic); setPage('trust'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openAccount = () => { clearSharedShelfRoute(); if (user) { setLibraryBusy(true); setLibraryError(false) }; setPage('account'); setAuthError(''); setAuthMessage(''); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthBusy(true); setAuthError(''); setAuthMessage('')
    try {
      if (authMode === 'forgot') {
        await requestPasswordReset(authEmail)
        setAuthMessage(t.resetSent)
      } else if (authMode === 'reset_password') {
        if (authPassword.length < 8) throw new Error('Mot de passe trop court.')
        await updateAccountPassword(authPassword)
        setAuthPassword(''); setPasswordRecovery(false); setAuthMode('signin')
        setAuthMessage(t.passwordUpdated)
      } else if (authMode === 'signup') {
        const result = await signUp(authEmail, authPassword, displayName.trim())
        setAuthMessage(result.needsEmailConfirmation ? t.accountConfirmed : t.accountReady)
        if (result.user && !result.needsEmailConfirmation) setUser(result.user)
      } else {
        const result = await signIn(authEmail, authPassword)
        setUser(result.user)
        if (result.user) { setLibraryBusy(true); setLibraryError(false) }
        setAuthMessage(t.signedIn)
      }
    } catch {
      setAuthError(authMode === 'signin' ? t.signInFailed : authMode === 'forgot' ? t.forgotFailed : authMode === 'reset_password' ? t.resetFailed : t.signupFailed)
    } finally { setAuthBusy(false) }
  }
  const submitCreatorProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setCreatorFormBusy(true); setCreatorFormMessage('')
    try {
      const creator = await createMyCreator(user.id, creatorFormName, creatorFormCountry, creatorFormBio)
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setMyCreator(creator); setCreatorWorkList([]); setCreatorMetrics(null); setCreatorMetricsError(false); setCreatorLoadState('ready')
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage(t.creatorProfileReady)
    } catch { setCreatorFormMessage(t.creatorProfileFailed) }
    finally { setCreatorFormBusy(false) }
  }
  const selectWorkPages = async (files: FileList | null) => {
    if (!files?.length) { setNewWorkFiles([]); setNewWorkPagesMessage(''); return }
    setNewWorkPagesBusy(true); setNewWorkFiles([]); setNewWorkPagesMessage(language === 'fr' ? 'Préparation des images…' : 'Preparing images…')
    try { const pages = await prepareCreatorPages(files, language); setNewWorkFiles(pages); setNewWorkPagesMessage(language === 'fr' ? `${pages.length} pages prêtes à être envoyées.` : `${pages.length} pages are ready to upload.`) }
    catch (error) { setNewWorkPagesMessage(error instanceof Error ? error.message : (language === 'fr' ? 'Le fichier n’a pas pu être préparé.' : 'Could not prepare the file.')) }
    finally { setNewWorkPagesBusy(false) }
  }
  const selectChapterPages = async (files: FileList | null) => {
    if (!files?.length) { setNewChapterFiles([]); setNewChapterPagesMessage(''); return }
    setNewChapterPagesBusy(true); setNewChapterFiles([]); setNewChapterPagesMessage(language === 'fr' ? 'Préparation des images…' : 'Preparing images…')
    try { const pages = await prepareCreatorPages(files, language); setNewChapterFiles(pages); setNewChapterPagesMessage(language === 'fr' ? `${pages.length} pages prêtes à être envoyées.` : `${pages.length} pages are ready to upload.`) }
    catch (error) { setNewChapterPagesMessage(error instanceof Error ? error.message : (language === 'fr' ? 'Le fichier n’a pas pu être préparé.' : 'Could not prepare the file.')) }
    finally { setNewChapterPagesBusy(false) }
  }
  const submitCreatorWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !myCreator) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      const work = await createDraftWithPages(user.id, myCreator, {
        title: newWorkTitle, genre: newWorkGenre, format: newWorkFormat, language: newWorkLanguage,
        price: Number(newWorkPrice), prices: { XOF: Number(newWorkPrice), ...Object.fromEntries(Object.entries(newWorkRegionalPrices).map(([currency, amount]) => [currency, amount.trim() ? Number(amount) : null])) }, description: newWorkDescription, preorderEnabled: newWorkPreorder, readerEffect: newWorkReaderEffect,
      }, newWorkFiles)
      setNewChapterWorkId(work.id)
      setNewWorkTitle(''); setNewWorkDescription(''); setNewWorkFiles([]); setNewWorkPagesMessage(''); setNewWorkRegionalPrices({ NGN: '', KES: '', EUR: '', USD: '' }); setNewWorkPreorder(false); setNewWorkReaderEffect('none')
      setCreatorWorkList(await fetchMyWorks(myCreator.id))
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage(t.workCreated)
    } catch { setCreatorFormMessage(t.workCreateFailed) }
    finally { setNewWorkBusy(false) }
  }
  const submitCreatorChapter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !myCreator || !newChapterWorkId) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      const chapter = await appendChapterWithPages(user.id, myCreator, newChapterWorkId, newChapterTitle, newChapterIsPreview, {
        XOF: Number(newChapterPrice), ...Object.fromEntries(Object.entries(newChapterRegionalPrices).map(([currency, amount]) => [currency, amount.trim() ? Number(amount) : null])),
      }, newChapterFiles)
      setNewChapterTitle(''); setNewChapterFiles([]); setNewChapterPagesMessage(''); setNewChapterIsPreview(false); setNewChapterPrice('500'); setNewChapterRegionalPrices({ NGN: '', KES: '', EUR: '', USD: '' })
      setCreatorWorkList(await fetchMyWorks(myCreator.id))
      setCreatorFormMessage(t.chapter + ' ' + chapter.chapter_number + ' ' + t.chapterSaved)
    } catch { setCreatorFormMessage(t.chapterSaveFailed) }
    finally { setNewWorkBusy(false) }
  }

  const startSimulatedChapterPurchase = async () => {
    const chapter = availableChapters.find((item) => item.id === selectedChapterId)
    if (!chapter || chapter.is_free_preview) return
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour acheter ce chapitre.'); return }
    if (!chapterPrice) { setCheckoutMessage('Aucun prix défini pour ce chapitre dans cette devise.'); return }
    setCheckoutBusy(true); setCheckoutMessage('')
    try {
      const result = await simulateChapterPurchase(chapter.id, purchaseCurrency)
      setCheckoutMessage(result.already_owned ? 'Ce chapitre est déjà accessible dans votre compte.' : 'Chapitre ajouté à vos achats en simulation. Aucun débit réel n’a été effectué.')
    } catch (error) { setCheckoutMessage((error instanceof Error ? error.message : 'L’achat simulé du chapitre n’a pas abouti.') + ' Aucun débit réel n’a été effectué.') }
    finally { setCheckoutBusy(false) }
  }

  const publishChapter = async (workId: string, chapterId: string) => {
    if (!myCreator) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      await publishCreatorChapter(myCreator, workId, chapterId)
      const updatedCreator = myCreator.status === 'published' ? myCreator : { ...myCreator, status: 'published' }
      setMyCreator(updatedCreator)
      setCreatorWorkList(await fetchMyWorks(updatedCreator.id))
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage(language === 'fr' ? 'Chapitre publié. Il est maintenant visible aux lecteurs.' : 'Chapter published. Readers can now view it.')
    } catch { setCreatorFormMessage(language === 'fr' ? 'Le chapitre n’a pas pu être publié. Vérifiez ses pages et réessayez.' : 'Could not publish the chapter. Check its pages and try again.') }
    finally { setNewWorkBusy(false) }
  }
  const openPreview = async (chapterId = selectedChapterId || requestedReaderChapterId) => {
    setReaderMode(dataSaver ? 'page' : 'vertical')
    offlineObjectUrls.forEach((url) => URL.revokeObjectURL(url))
    setOfflineObjectUrls([]); setOfflineMode(false); setOfflineStatus('')
    setPage('reader')
    setReaderPageNumber(requestedReaderPage)
    setProgressMessage('')
    setPreviewPages([])
    setReaderTranslation([])
    setPreviewAccess('preview')
    setPreviewWatermarkId(null)
    setPreviewErrorMessage('')
    setReaderChapterTitle(availableChapters.find((chapter) => chapter.id === chapterId)?.title ?? '')
    setReaderChapterNumber(availableChapters.find((chapter) => chapter.id === chapterId)?.chapter_number ?? 1)
    setReaderChapterId(chapterId || null)
    if (!usesSupabase) {
      setPreviewState('demo')
      return
    }
    setPreviewState('loading')
    try {
      const result = await fetchPreviewPages(selected.id, chapterId || undefined)
      if (!result?.pages.length) throw new Error('Aucun aperçu chargé.')
      setPreviewPages(result.pages)
      setPreviewAccess(result.access)
      setPreviewWatermarkId(result.watermark_id)
      setReaderChapterTitle(result.chapter_title ?? 'Chapitre 1')
      setReaderChapterNumber(result.chapter_number ?? 1)
      setReaderChapterId(result.chapter_id)
      setPreviewState('ready')
      if (result.access === 'purchased' && user) {
        const saved = library.find((entry) => entry.id === selected.id)
        if (saved?.page_number) setReaderPageNumber(Math.min(saved.page_number, result.pages.length))
        else setReaderPageNumber(Math.min(requestedReaderPage, result.pages.length))
      }
    } catch (error) {
      setPreviewErrorMessage(error instanceof Error ? error.message : 'Impossible de charger l’aperçu. Le contenu réservé reste inaccessible.')
      setPreviewState('error')
    }
  }

  const downloadOfflineChapter = async () => {
    const chapter = availableChapters.find((item) => item.id === selectedChapterId)
    if (!user || !chapter || !authClient || !usesSupabase || offlineBusy) return
    setOfflineBusy(true); setOfflineStatus('Vérification de l’achat…')
    try {
      const result = await fetchPreviewPages(selected.id, chapter.id, { offlineDownload: true })
      if (!result || result.access !== 'purchased' || !result.pages.length || !result.chapter_id) throw new Error('Ce chapitre doit être acheté avant son téléchargement hors ligne.')
      await prepareOfflineChapter({ userId: user.id, chapterId: result.chapter_id, workId: selected.id, work: selected, chapterTitle: result.chapter_title ?? chapter.title, chapterNumber: result.chapter_number ?? chapter.chapter_number, pageCount: result.pages.length })
      let saved = 0
      for (const page of result.pages) {
        if (await hasOfflinePage(user.id, result.chapter_id, page.page_number)) { saved++; continue }
        const response = await fetch(page.signed_url)
        if (!response.ok) throw new Error('Une page n’a pas pu être téléchargée. Réessayez pour reprendre.')
        await storeEncryptedOfflinePage(user.id, result.chapter_id, selected.id, page.page_number, await response.blob())
        saved++
        setOfflineStatus(`Téléchargement chiffré… ${saved}/${result.pages.length}`)
      }
      await completeOfflineDownload(user.id, result.chapter_id, result.pages.length)
      setOfflineStatus('Chapitre prêt à lire hors ligne.')
    } catch (error) { setOfflineStatus(error instanceof Error ? error.message : 'Le téléchargement a échoué. Réessayez pour le reprendre.') }
    finally { setOfflineBusy(false) }
  }

  const openOfflineChapter = async (chapterId: string) => {
    if (!user) return
    setOfflineStatus('Déchiffrement du chapitre…')
    try {
      const result = await readOfflineChapter(user.id, chapterId)
      offlineObjectUrls.forEach((url) => URL.revokeObjectURL(url))
      setOfflineObjectUrls(result.objectUrls); setOfflineMode(true); setOfflineStatus('')
      setSelected(result.chapter.work); setPreviewPages(result.pages); setPreviewAccess('purchased'); setPreviewWatermarkId(null)
      setReaderChapterTitle(result.chapter.chapterTitle); setReaderChapterNumber(result.chapter.chapterNumber); setReaderChapterId(result.chapter.chapterId)
      setReaderPageNumber(Math.min(result.chapter.progressPage, result.pages.length)); setReaderTranslation([])
      setPreviewErrorMessage(''); setProgressMessage(''); setPreviewState('ready'); setPage('reader'); window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) { setOfflineStatus(error instanceof Error ? error.message : 'Ce chapitre hors ligne ne peut pas être ouvert.') }
  }

  useEffect(() => {
    if (page !== 'reader' || !readerChapterId || !usesSupabase || offlineMode) return
    let current = true
    void fetchValidatedTranslation(selected.id, readerChapterId, language)
      .then((segments) => { if (current) setReaderTranslation(segments) })
      .catch(() => { if (current) setReaderTranslation([]) })
    return () => { current = false }
  }, [page, selected.id, readerChapterId, language, offlineMode])

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || readerMode !== 'vertical') return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reader-page]'))
    if (!nodes.length) return
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0]
      const pageNumber = Number((visible?.target as HTMLElement | undefined)?.dataset.readerPage)
      if (Number.isFinite(pageNumber) && pageNumber > 0) setReaderPageNumber(pageNumber)
    }, { threshold: [0.35, 0.6, 0.85] })
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [page, previewState, readerMode, previewPages.length])

  useEffect(() => {
    if (page !== 'reader' || readerMode !== 'page' || (previewState !== 'ready' && previewState !== 'demo')) return
    const totalPages = previewState === 'demo' ? 3 : previewPages.length
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
      if (event.key === 'ArrowLeft') setReaderPageNumber((number) => Math.max(1, number - 1))
      else if (event.key === 'ArrowRight') setReaderPageNumber((number) => Math.min(totalPages, number + 1))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [page, previewState, readerMode, previewPages.length])

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || readerMode !== 'page') return
    const node = document.querySelector<HTMLElement>('[data-reader-page="' + readerPageNumber + '"]')
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [page, previewState, readerMode, readerPageNumber])

  const resumeLibraryEntry = (entry: LibraryWork) => {
    openWork(entry.work, entry.page_number ?? 1, entry.chapter_id ?? '')
  }

  const leaveReader = () => {
    if (!offlineMode && previewState === 'ready' && previewAccess === 'purchased' && user) {
      void saveReadingProgress(user.id, selected.id, readerChapterId, readerPageNumber, readerPageNumber / Math.max(previewPages.length, 1) * 100)
    }
    if (offlineMode) { offlineObjectUrls.forEach((url) => URL.revokeObjectURL(url)); setOfflineObjectUrls([]); setOfflineMode(false) }
    setCommentsBusy(true)
    setCommentsError(false)
    setPage('work')
  }

  const refreshReaderCollections = async () => {
    if (!user) return
    const [entries, favorites, shelves] = await Promise.all([fetchLibrary(), fetchFavorites(), fetchReaderShelves()])
    setLibrary(entries); setFavoriteWorks(favorites); setReaderShelves(shelves)
  }

  const submitShelf = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await createReaderShelf(user.id, newShelfName)
      setNewShelfName('')
      await refreshReaderCollections()
      setCollectionMessage(t.shelfCreated)
    } catch { setCollectionMessage(t.shelfCreateFailed) }
    finally { setCollectionBusy(false) }
  }

  const submitShelfWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!shelfTarget || !shelfWorkTarget) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await addWorkToShelf(shelfTarget, shelfWorkTarget)
      await refreshReaderCollections()
      setCollectionMessage(t.workAddedShelf)
    } catch { setCollectionMessage(t.workAddShelfFailed) }
    finally { setCollectionBusy(false) }
  }

  const deleteShelfWork = async (shelfId: string, workId: string) => {
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await removeWorkFromShelf(shelfId, workId)
      await refreshReaderCollections()
      setCollectionMessage(t.workRemovedShelf)
    } catch { setCollectionMessage(t.workRemoveShelfFailed) }
    finally { setCollectionBusy(false) }
  }

  const toggleShelfSharing = async (shelf: ReaderShelf) => {
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await setReaderShelfPublic(shelf.id, !shelf.is_public)
      await refreshReaderCollections()
      if (!shelf.is_public) {
        const url = new URL(window.location.href); url.search = ''; url.searchParams.set('liste', shelf.id)
        try { await navigator.clipboard.writeText(url.toString()); setCollectionMessage(language === 'fr' ? 'Lien public copié. Toute personne avec ce lien peut consulter cette liste.' : 'Public link copied. Anyone with this link can view the list.') }
        catch { setCollectionMessage((language === 'fr' ? 'Liste partagée. Copiez ce lien pour l’envoyer : ' : 'List shared. Copy this link to send it: ') + url.toString()) }
      } else setCollectionMessage(language === 'fr' ? 'Cette liste est de nouveau privée. Son lien public ne fonctionne plus.' : 'This list is private again. Its public link no longer works.')
    } catch { setCollectionMessage(language === 'fr' ? 'Le partage de cette liste n’a pas pu être modifié.' : 'Could not update sharing for this list.') }
    finally { setCollectionBusy(false) }
  }

  const deleteFavorite = async (workId: string) => {
    if (!user) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await setFavorite(user.id, workId, false)
      await refreshReaderCollections()
      setCollectionMessage(language === 'fr' ? 'Œuvre retirée des favoris.' : 'Story removed from favourites.')
    } catch { setCollectionMessage(language === 'fr' ? 'Le favori n’a pas pu être retiré. Réessayez.' : 'Could not remove the favourite. Try again.') }
    finally { setCollectionBusy(false) }
  }

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || previewAccess !== 'purchased' || !user || !previewPages.length || offlineMode) return
    const progressPercent = readerPageNumber / previewPages.length * 100
    const timer = window.setTimeout(() => {
      void saveReadingProgress(user.id, selected.id, readerChapterId, readerPageNumber, progressPercent)
        .then(() => setProgressMessage('Progression enregistrée.'))
        .catch(() => setProgressMessage('La progression n’a pas pu être enregistrée.'))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [page, previewState, previewAccess, user, selected.id, readerChapterId, readerPageNumber, previewPages.length, offlineMode])

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || !offlineMode || !user || !readerChapterId) return
    const timer = window.setTimeout(() => { void saveOfflineProgress(user.id, readerChapterId, readerPageNumber) }, 300)
    return () => window.clearTimeout(timer)
  }, [page, previewState, offlineMode, user, readerChapterId, readerPageNumber])

  return (
    <div className={'site-shell ' + (dark ? 'theme-dark' : '')}>
      <a className="skip-link" href="#main-content">{t.skipToContent}</a>
      <div className="topline"><span>{t.toplineLeft}</span><span className="topline-right"><span className="top-dot" /> {t.toplineRight}</span></div>
      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => followInternalLink(event, goHome)} aria-label={language === 'fr' ? 'Tchitchavi — accueil' : 'Tchitchavi — home'}><span className="brand-symbol"><span /></span><span>Tchitchavi<span className="brand-period">.</span></span></a>
        <nav id="primary-navigation" className={'main-nav ' + (menuOpen ? 'is-open' : '')} aria-label={language === 'fr' ? 'Navigation principale' : 'Main navigation'}>
          <a className={page === 'discover' ? 'active' : ''} aria-current={page === 'discover' ? 'page' : undefined} href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.navDiscover}</a>
          <a href="/#creators" onClick={(event) => followInternalLink(event, () => goHomeSection('creators'))}>{t.navCreators}</a>
          <a href="/#selections" onClick={(event) => followInternalLink(event, () => goHomeSection('selections'))}>{t.navPass}</a>
          <button className="mobile-account" onClick={openAccount}>{user ? t.account : t.signIn}</button>
          <button className="mobile-language" onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}>{language === 'fr' ? 'English' : 'Français'}</button>
          <button className="mobile-theme" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? (language === 'fr' ? 'Passer au mode clair' : 'Switch to light mode') : (language === 'fr' ? 'Passer au mode sombre' : 'Switch to dark mode')}</button>
        </nav>
        <div className="header-actions">
          <button className="header-account" onClick={openAccount}>{user ? t.account : t.signIn}</button>
          <button className="icon-button language-button" aria-label={t.language} onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}><Globe2 size={17} /><span>{language.toUpperCase()}</span></button>
          <button className="icon-button theme-button" aria-label={t.theme} onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="icon-button menu-toggle" aria-label={menuOpen ? t.closeMenu : t.openMenu} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}<span>{menuOpen ? t.closeMenu : t.openMenu}</span></button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {page === 'home' && <>
          <section className="hero-section">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" />{t.eyebrow}</div>
              <h1>{t.hero.split('\n').map((line, index) => <span key={line}>{index === 1 ? <>{line.split(' ').slice(0, -1).join(' ')} <em>{line.split(' ').at(-1)}</em></> : line}<br /></span>)}</h1>
              <p className="hero-description">{t.intro}</p>
              <div className="hero-ctas"><a className="button-primary" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.explore}<ArrowRight size={17} /></a><a className="button-text" href="#latest" onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); document.getElementById('latest')?.scrollIntoView({ behavior: 'smooth' }) }}>{t.seeLatest} <ArrowDown size={15} /></a></div>
              <div className="hero-note"><span className="note-rule" />{t.heroNote}</div>
            </div>
            <div className="hero-art" aria-label={language === 'fr' ? 'Sélection de couvertures originales de démonstration' : 'A selection of original demo covers'}>
              <div className="hero-art-caption"><span className="caption-star">✳</span><span>{t.heroCaptionLine1}<br />{t.heroCaptionLine2}</span></div>
              <div className="hero-paper" />
              <div className="hero-book hero-book-back"><Cover work={works[2] ?? demoWorks[2]} /></div>
              <div className="hero-book hero-book-front"><Cover work={works[0] ?? demoWorks[0]} /></div>
              <div className="hero-orbit-line" />
              <div className="hero-counter"><span>✳</span><span className="counter-divider" /><span>{t.heroDemoCounter}</span></div>
              <span className="demo-stamp hero-demo-stamp">{t.heroDemoBadge}</span>
              <span className="hero-side-label">{t.heroSideLabel}</span>
            </div>
          </section>

          <section className="intro-strip"><span className="intro-star">✳</span><span>{t.introStripText}</span><a href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.introStripLink} <ArrowRight size={14} /></a></section>

          <section className="catalog-section" id="latest">
            <div className="section-heading"><div><span className="section-kicker">{t.catalogKicker}</span><h2>{t.latest}</h2><p>{t.latestSub}</p></div><a className="link-arrow" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.seeAll}<ArrowRight size={16} /></a></div>
            {loadState === 'loading' ? <div className="loading-row" aria-live="polite">{t.loading}<span className="loading-line" /></div> : loadState === 'error' ? <div className="error-panel" role="alert"><span>{t.network}</span><button onClick={() => window.location.reload()}>{t.retry}</button></div> : <div className="work-grid featured-grid">{works.slice(0, 4).map((work) => <WorkCard key={work.id} work={work} language={language} onOpen={openWork} />)}</div>}
            <div className="catalog-foot"><span>{t.catalogFootNote}</span><a className="button-outline" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.all}<ArrowRight size={15} /></a></div>
          </section>

          <section className="statement-section" id="approach"><div className="statement-index">02 <span>—</span> {t.spiritIndex}</div><div className="statement-content"><p className="statement-mark">«</p><h2>{t.quote}</h2><p className="statement-sub">{t.makersSub}</p><a className="button-light" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.become}<ArrowRight size={16} /></a></div><div className="statement-drawing" aria-hidden="true"><span className="drawing-sun" /><span className="drawing-circle" /><span className="drawing-line" /></div></section>

          {homeCreatorItems.length > 0 && <section className="creator-spotlight" id="creators"><div className="section-heading"><div><span className="section-kicker">{isDemoCatalog ? (language === 'fr' ? 'CRÉATEURS DE DÉMONSTRATION' : 'DEMO CREATORS') : (language === 'fr' ? 'CRÉATEURS DU CATALOGUE' : 'CATALOGUE CREATORS')}</span><h2>{t.creatorsHeading}</h2><p>{t.creatorsIntro}</p></div><a className="link-arrow" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.seeAll}<ArrowRight size={16} /></a></div><div className="creator-spotlight-grid">{homeCreatorItems.slice(0, 6).map((creator) => <a key={creator.name} className="creator-spotlight-card" href={'/?createur=' + encodeURIComponent(creator.name)} onClick={(event) => followInternalLink(event, () => void openCreator(creator.name))}><span className="creator-avatar" aria-hidden="true">{creator.name.slice(0, 1)}</span><span className="creator-spotlight-copy"><strong>{creator.name}</strong><span>{countryLabels[language][creator.country] ?? creator.country}</span>{creator.bio && <small>{creator.bio}</small>}<span className="creator-spotlight-count">{creator.count} {creator.count === 1 ? t.creatorWorkSingular : t.creatorWorksCount}<ArrowRight size={14} /></span></span></a>)}</div></section>}

          {curatedWorks.length > 0 && <section className="curated-section" id="selections"><div className="section-heading"><div><span className="section-kicker">{isDemoCatalog ? t.selectionDemoKicker : t.selectionLiveKicker}</span><h2>{t.pick}</h2><p>{t.pickSub}</p></div></div><div className="curated-layout">{curatedWorks.map((work, index) => <a key={work.id} href={workPath(work)} className={'curated-card curated-' + (index + 1)} onClick={(event) => followInternalLink(event, () => openWork(work))}><Cover work={work} className="curated-cover" artOnly /><span className="curated-meta"><span>{genreLabels[language][work.genre] ?? work.genre} · {countryLabels[language][work.country] ?? work.country}</span><strong>{work.title}</strong><span>{work.creator}<ArrowRight size={14} /></span></span></a>)}</div></section>}

          {works.some((work) => work.pass_eligible) && <section className="catalog-section pass-catalog-section"><div className="section-heading"><div><span className="section-kicker">{language === 'fr' ? 'LECTURE TEMPORAIRE · 30 JOURS' : 'ROTATING LIBRARY · 30 DAYS'}</span><h2>{language === 'fr' ? 'À découvrir avec le Pass' : 'Explore with the Pass'}</h2><p>{language === 'fr' ? 'Les œuvres du catalogue tournant, proposées par leurs créateurs et choisies par l’administration.' : 'Stories in the rotating library, offered by their creators and selected by the team.'}</p></div><button className="button-outline" onClick={() => openAccount()}>{language === 'fr' ? 'Voir mon Pass' : 'View my Pass'}</button></div><div className="work-grid">{works.filter((work) => work.pass_eligible).slice(0, 4).map((work) => <WorkCard key={work.id} work={work} language={language} onOpen={openWork} />)}</div></section>}

          <section className="signup-section" id="signup-note"><div><span className="section-kicker">{t.signupKicker}</span><h2>{t.makers}</h2><p>{t.signupBody}</p></div><a className="button-primary" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.signupCta}<ArrowRight size={16} /></a><span className="signup-decoration">T.</span></section>
        </>}

        {page === 'not-found' && <section className="not-found-page" aria-labelledby="not-found-title">
          <span className="section-kicker">{t.notFoundKicker}</span>
          <h1 id="not-found-title">{t.notFoundTitle}</h1>
          <p>{t.notFoundBody}</p>
          <form className="not-found-search" role="search" onSubmit={(event) => { event.preventDefault(); goDiscover() }}>
            <label htmlFor="not-found-query">{t.notFoundSearch}</label>
            <div><input id="not-found-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} /><button className="button-primary" type="submit">{t.notFoundSearchAction}<ArrowRight size={16} /></button></div>
          </form>
          <a className="button-text" href="/" onClick={(event) => followInternalLink(event, goHome)}>{t.notFoundHome}<ArrowRight size={16} /></a>
        </section>}

        {page === 'work' && !showWorkDetails && <section className="work-detail-page"><a className="back-link" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}><ArrowLeft size={15} />{t.back}</a>{routeWorkError ? <div className="empty-state" role="alert"><h1>{t.network}</h1><button className="button-outline" onClick={() => window.location.reload()}>{t.retry}</button></div> : <div className="loading-row" aria-live="polite">{t.loading}<span className="loading-line" /></div>}</section>}

        {page === 'discover' && <section className="discovery-page">
          <a className="back-link" href="/" onClick={(event) => followInternalLink(event, goHome)}><ArrowLeft size={15} /> {t.home}</a>
          <div className="discovery-heading"><div><span className="section-kicker">{t.discoveryKicker}</span><h1>{t.all}</h1><p>{t.discoveryIntro}</p></div>{isDemoCatalog && <span className="demo-catalog-badge"><span />{t.demo}</span>}</div>
          <div className="filter-bar">
            <label className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.searchWork} /></label>
            <label className="select-field"><SlidersHorizontal size={16} aria-hidden="true" /><select id="genre-filter" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label={t.genres}><option value="">{t.genres}</option>{genres.map((item) => <option key={item} value={item}>{genreLabels[language][item]}</option>)}</select></label>
            <label className="select-field"><select value={format} onChange={(e) => setFormat(e.target.value)} aria-label={t.formats}><option value="">{t.formats}</option>{formats.map((item) => <option key={item} value={item}>{formatLabels[language][item]}</option>)}</select></label>
            <label className="select-field"><select value={workLanguage} onChange={(e) => setWorkLanguage(e.target.value)} aria-label={t.languageFilter}><option value="">{t.allLanguages}</option><option value="Français">Français</option><option value="English">English</option></select></label>
            <label className="select-field"><select value={country} onChange={(e) => setCountry(e.target.value)} aria-label={t.countryFilter}><option value="">{t.allCountries}</option>{countries.map((item) => <option key={item} value={item}>{countryLabels[language][item] ?? item}</option>)}</select></label>
            <label className="select-field"><select value={priceBand} onChange={(e) => setPriceBand(e.target.value)} aria-label={t.priceFilter}><option value="">{t.allPrices}</option><option value="free">{t.free}</option><option value="under-1500">{t.under1500}</option><option value="1500-2500">{t.from1500to2500}</option><option value="over-2500">{t.over2500}</option></select></label>
            <label className="select-field"><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t.sortWorks}><option value="popular">{t.popular}</option><option value="newest">{t.newest}</option><option value="price-low">{t.priceLow}</option><option value="price-high">{t.priceHigh}</option></select></label>
          </div>
          {catalogBundles.length > 0 && <section className="bundle-catalog" aria-labelledby="bundle-heading"><div className="section-heading"><div><span className="section-kicker">{language === 'fr' ? 'OFFRES DE CRÉATEURS' : 'CREATOR OFFERS'}</span><h2 id="bundle-heading">{language === 'fr' ? 'Packs d’histoires' : 'Story bundles'}</h2><p>{language === 'fr' ? 'Plusieurs œuvres d’un même créateur, réunies à prix réduit.' : 'Several stories by one creator, brought together at a lower price.'}</p></div></div><div className="bundle-grid">{catalogBundles.map((bundle) => <article className="bundle-card" key={bundle.id}><div><span className="section-kicker">{language === 'fr' ? 'PAR' : 'BY'} {bundle.creator.toUpperCase()} · {bundle.works.length} {language === 'fr' ? 'ŒUVRES' : 'STORIES'}</span><h3>{bundle.title}</h3><p>{bundle.description}</p></div><ul>{bundle.works.map((work) => <li key={work.id}><button onClick={() => openWork(work)}>{work.title}<span>{formatLabels[language][work.format] ?? work.format} · {genreLabels[language][work.genre] ?? work.genre}</span></button></li>)}</ul><div className="bundle-card-buy"><strong>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: bundle.currency }).format(bundle.price)}</strong><button className="button-primary" onClick={() => void buyBundle(bundle)} disabled={Boolean(bundleBusyId)}>{bundleBusyId === bundle.id ? t.simulation : t.buyPack} <ArrowRight size={15} /></button></div></article>)}</div>{bundleMessage && <p className="auth-message" role="status">{bundleMessage}</p>}</section>}
          <div className="results-line"><span><strong>{filtered.length}</strong> {filtered.length === 1 ? t.resultSingular : t.results}</span><span>FR · EN <span className="muted-dot">●</span> {isDemoCatalog ? t.demoWorks : t.publishedWorks} <button className="filter-reset" onClick={() => { setQuery(''); setGenre(''); setFormat(''); setCountry(''); setWorkLanguage(''); setPriceBand(''); setSort('newest') }}>{t.clearFilters}</button></span></div>
          {loadState === 'loading' ? <div className="loading-row">{t.loading}<span className="loading-line" /></div> : loadState === 'error' ? <div className="empty-state"><span className="empty-symbol">!</span><h2>{t.network}</h2><button className="button-outline" onClick={() => window.location.reload()}>{t.retry}</button></div> : filtered.length ? <div className="work-grid discovery-grid">{filtered.map((work) => <WorkCard key={work.id} work={work} language={language} onOpen={openWork} />)}</div> : <div className="empty-state"><span className="empty-symbol">⌕</span><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p><button className="button-outline" onClick={() => { setQuery(''); setGenre(''); setFormat(''); setCountry(''); setWorkLanguage(''); setPriceBand(''); setSort('newest') }}>{t.reset}</button></div>}
        </section>}

        {showWorkDetails && <section className="work-detail-page">
          <a className="back-link" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}><ArrowLeft size={15} />{t.back}</a>
          <div className="work-detail">
            <div className="detail-cover-wrap"><Cover work={selected} className="detail-cover" />{selected.is_demo && <span className="demo-stamp">{t.demoLabel}</span>}</div>
            <div className="detail-copy">
              <span className="section-kicker">{(genreLabels[language][selected.genre] ?? selected.genre).toUpperCase()} <span className="muted-dot">·</span> {(formatLabels[language][selected.format] ?? selected.format).toUpperCase()}</span>
              <h1>{selected.title}</h1>
              <p className="detail-byline">{t.by} <strong>{selected.creator}</strong> <span>·</span> {countryLabels[language][selected.country] ?? selected.country}</p>
              <p className="detail-description">{selected.description}</p>
              <div className="detail-tags"><span>{selected.language}</span><span>{formatLabels[language][selected.format] ?? selected.format}</span><span>{countryLabels[language][selected.country] ?? selected.country}</span></div>
              <div className="detail-facts"><span><strong>{selected.chapters}</strong> {t.chapters}</span><span><strong>{selected.pages}</strong> {t.pages}</span><span><Heart size={16} /> {t.originalStory}</span></div>
              <div className="detail-purchase">
                <div><label htmlFor="purchase-currency">{t.currency}</label><select id="purchase-currency" value={purchaseCurrency} onChange={(event) => changePurchaseCurrency(event.target.value)}>{['XOF', 'NGN', 'KES', 'EUR', 'USD'].map((currency) => <option key={currency}>{currency}</option>)}</select><strong>{priceBusy ? '…' : workPrice ? new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: workPrice.currency }).format(workPrice.amount) : t.noPrice}</strong></div>
                {selected.preorder_open ? <button className="button-primary" onClick={() => void startSimulatedPreorder()} disabled={checkoutBusy || priceBusy || !usesSupabase || !workPrice}>{checkoutBusy ? t.simulation : t.preorder} <ArrowRight size={16} /></button> : <><button className="button-primary" onClick={() => void openPreview()}>{t.readPreview}<ArrowRight size={16} /></button><button className="button-outline purchase-test" onClick={() => void startSimulatedPurchase()} disabled={checkoutBusy || priceBusy || !usesSupabase || !workPrice}>{checkoutBusy ? t.simulation : t.testPurchase} <ArrowRight size={16} /></button></>}
                <p>{selected.preorder_open ? t.preorderInfo : t.purchaseInfo}</p>
                <p className="payment-methods-line">{t.paymentChannelsLabel}</p>
              </div>
              {checkoutMessage && <p className="auth-message" role="status">{checkoutMessage}</p>}
              <button className="favorite-action" onClick={() => void toggleFavorite()} disabled={favoriteBusy}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} />{favoriteBusy ? t.wait : favorite ? t.favorites : t.addFavorite}</button>
              {favoriteMessage && <p className="auth-message" role="status">{favoriteMessage}</p>}
              <button className="creator-link" onClick={() => void openCreator(selected.creator)}><span className="creator-avatar">{selected.creator.slice(0, 1)}</span><span><small>{t.creatorProfileLink}</small><strong>{selected.creator}</strong></span><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="detail-lower"><span>{t.about}</span><p>{selected.longDescription}</p></div>
          {!selected.preorder_open && <section className="work-comments">
            <div><span className="section-kicker">{t.community}</span><h2>{t.conversation}</h2><p>{t.conversationIntro}</p></div>
            {selected.is_demo ? <p className="auth-notice">{t.demoComments}</p> : commentsBusy && !workComments.length ? <p aria-live="polite">{t.loadingComments}</p> : commentsError ? <p className="auth-error" role="alert">{t.commentsError}</p> : workComments.length ? <ul className="comment-list">{workComments.map((comment) => <li key={comment.id}><p>{comment.body}</p><time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB')}</time></li>)}</ul> : <p>{t.noComments}</p>}
            {!selected.is_demo && <form className="comment-form" onSubmit={(event) => void submitComment(event)}><label htmlFor="work-comment">{t.yourComment}</label><textarea id="work-comment" required maxLength={4000} rows={4} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder={t.commentPlaceholder} /><div><span>{commentDraft.length}/4000</span><button className="button-outline" type="submit" disabled={commentsBusy || !commentDraft.trim()}>{commentsBusy ? t.simulation : t.publish}</button></div>{commentMessage && <p className="auth-message" role="status">{commentMessage}</p>}</form>}
          </section>}
        </section>}
        {showWorkDetails && selected.pass_eligible && <p className="pass-eligibility">{t.passEligibility} <button className="filter-reset" onClick={() => { openAccount(); setAuthMessage(user ? (language === 'fr' ? 'Consultez votre Pass lecture.' : 'Check your reading pass.') : (language === 'fr' ? 'Connectez-vous pour activer le Pass de démonstration.' : 'Sign in to activate the demo pass.')) }}>{t.passLink}</button></p>}

        {showWorkDetails && !selected.is_demo && !selected.preorder_open && usesSupabase && <section className="chapter-picker">
          <div><span className="section-kicker">{language === 'fr' ? 'LECTURE' : 'READING'}</span><h2>{t.chooseChapter}</h2></div>
          {chapterWorkId !== selected.id ? <p className="account-intro" aria-live="polite">{t.loadChapters}</p>
            : chapterError ? <div className="auth-error" role="alert">{language === 'fr' ? 'Les chapitres n’ont pas pu être chargés.' : 'Chapters could not be loaded.'}<button className="filter-reset" onClick={() => { setChapterError(false); void fetchWorkChapters(selected.id).then((chapters) => { setAvailableChapters(chapters); setSelectedChapterId(chapters[0]?.id ?? ''); setChapterWorkId(selected.id) }).catch(() => { setChapterError(true); setChapterWorkId(selected.id) }) }}>{t.retry}</button></div>
              : availableChapters.length ? <>
                <label htmlFor="chapter-choice">{language === 'fr' ? 'Chapitre' : 'Chapter'}<select id="chapter-choice" value={selectedChapterId} onChange={(event) => setSelectedChapterId(event.target.value)}>{availableChapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{language === 'fr' ? 'Chapitre' : 'Chapter'} {chapter.chapter_number} · {chapter.title}{chapter.is_free_preview ? (language === 'fr' ? ' · aperçu gratuit' : ' · free preview') : ''}</option>)}</select></label>
                {selectedChapterId && !availableChapters.find((chapter) => chapter.id === selectedChapterId)?.is_free_preview && <div className="chapter-purchase-row"><p>{chapterPriceBusy ? (language === 'fr' ? 'Recherche du prix…' : 'Checking price…') : chapterPrice ? t.chapterPrice + new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: chapterPrice.currency }).format(chapterPrice.amount) : t.noChapterPrice} {t.simulationNoCharge}</p><button className="button-outline" onClick={() => void startSimulatedChapterPurchase()} disabled={checkoutBusy || chapterPriceBusy || !chapterPrice || !usesSupabase}>{checkoutBusy ? t.simulation : t.buyChapter} <ArrowRight size={15} /></button>{user && <button className="button-outline" onClick={() => void downloadOfflineChapter()} disabled={offlineBusy}>{offlineBusy ? (language === 'fr' ? 'Préparation…' : 'Preparing…') : t.offlineDownload} <ArrowDown size={15} /></button>}</div>}
                {offlineStatus && showWorkDetails && <p className="auth-message offline-status" role="status">{offlineStatus}</p>}
              </>
                : <p className="auth-notice">{t.noPublishedChapters}</p>}
        </section>}

        {showWorkDetails && !selected.is_demo && !selected.preorder_open && <ReportForm user={user} workId={selected.id} language={language} onSignIn={() => { openAccount(); setAuthMessage(language === 'fr' ? 'Connectez-vous pour signaler cette œuvre.' : 'Sign in to report this work.')}} />}

        {showWorkDetails && !selected.is_demo && !selected.preorder_open && <CommentReportPicker comments={workComments} user={user} language={language} onSignIn={() => { openAccount(); setAuthMessage(language === 'fr' ? 'Connectez-vous pour signaler un commentaire.' : 'Sign in to report a comment.')}} />}

        {showWorkDetails && !selected.preorder_open && <WorkReviews key={selected.id + ':' + (user?.id ?? 'anonymous')} work={selected} user={user} language={language} onSignIn={() => { openAccount(); setAuthMessage(language === 'fr' ? 'Connectez-vous pour laisser un avis.' : 'Sign in to leave a review.')}} />}
        {showWorkDetails && !selected.is_demo && !selected.preorder_open && usesSupabase && <SimilarStories key={selected.id} workId={selected.id} catalogue={works} onOpen={openWork} language={language} genreLabels={genreLabels[language]} formatLabels={formatLabels[language]} countryLabels={countryLabels[language]} />}

        {page === 'shared-shelf' && <section className="discovery-page shared-shelf-page">
          <a className="back-link" href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}><ArrowLeft size={15} /> {t.navDiscover}</a>
          {sharedShelfBusy ? <div className="loading-row" aria-live="polite">{language === 'fr' ? 'Chargement de la liste partagée…' : 'Loading shared list…'}<span className="loading-line" /></div>
            : sharedShelfError || !sharedShelf ? <div className="empty-state" role="status"><span className="empty-symbol">⌕</span><h1>{language === 'fr' ? 'Cette liste n’est pas disponible' : 'This list is unavailable'}</h1><p>{language === 'fr' ? 'Son propriétaire l’a peut-être rendue privée, ou le lien est incomplet.' : 'Its owner may have made it private, or the link may be incomplete.'}</p><button className="button-outline" onClick={goDiscover}>{t.explore}</button></div>
              : <><div className="discovery-heading"><div><span className="section-kicker">{language === 'fr' ? 'LISTE DE LECTURE PARTAGÉE' : 'SHARED READING LIST'}</span><h1>{sharedShelf.name}</h1><p>{language === 'fr' ? `${sharedShelf.works.length} ${sharedShelf.works.length === 1 ? 'histoire sélectionnée' : 'histoires sélectionnées'} par un lecteur Tchitchavi.` : `${sharedShelf.works.length} ${sharedShelf.works.length === 1 ? 'story selected' : 'stories selected'} by a Tchitchavi reader.`}</p></div></div>
                {sharedShelf.works.length ? <div className="work-grid discovery-grid">{sharedShelf.works.map((work) => <WorkCard key={work.id} work={work} language={language} onOpen={openWork} />)}</div> : <div className="empty-state"><h2>{language === 'fr' ? 'Cette liste est vide pour le moment.' : 'This list is empty for now.'}</h2></div>}
              </>}
        </section>}

        {page === 'reader-profile' && readerProfileHandle && <PublicReaderProfile key={readerProfileHandle} handle={readerProfileHandle} onBack={goDiscover} onOpen={openWork} />}

        {page === 'creator' && <section className="discovery-page creator-page">
          <a className="back-link" href="/" onClick={(event) => followInternalLink(event, goBackFromCreator)}><ArrowLeft size={15} /> {creatorReturnPage === 'work' ? t.creatorBack : t.creatorBackGeneric}</a>
          <div className="creator-profile"><span className="creator-avatar creator-avatar-large">{creatorName.slice(0, 1)}</span><div><span className="section-kicker">{publicCreator ? t.creatorProfileHeading : t.creatorDemoFlag}</span><h1>{creatorName}</h1><p>{(() => { const rawCountry = publicCreator?.country ?? demoCreators.find((creator) => creator.name === creatorName)?.country; return rawCountry ? (countryLabels[language][rawCountry] ?? rawCountry) : (language === 'fr' ? 'Afrique de l’Ouest' : 'West Africa') })()}</p></div><button className="button-outline" onClick={() => void toggleCreatorFollow()} disabled={creatorBusy}>{creatorBusy ? t.wait : creatorFollowed ? t.followingCreator : t.followCreator}</button></div>
          {creatorMessage && <p className="auth-message" role="status">{creatorMessage}</p>}
          {publicCreatorLoading && <p className="account-intro" aria-live="polite">{t.creatorBioLoading}</p>}
          {publicCreatorError && <p className="auth-error" role="alert">{t.creatorBioFailed} <button className="filter-reset" onClick={() => { setPublicCreatorError(false); setPublicCreatorLoading(true); void fetchPublicCreator(creatorName).then(setPublicCreator).catch(() => setPublicCreatorError(true)).finally(() => setPublicCreatorLoading(false)) }}>{t.retry}</button></p>}
          <p className="creator-bio">{publicCreator?.biography ?? (() => { const demo = demoCreators.find((creator) => creator.name === creatorName); return demo ? (language === 'en' ? demo.bioEn : demo.bio) : (language === 'fr' ? 'Des histoires originales, imaginées par un créateur de la scène africaine.' : 'Original stories imagined by a creator from the African scene.') })()}</p>
          {usesSupabase && <CreatorSupport creatorName={creatorName} user={user} onSignIn={() => { openAccount(); setAuthMessage(language === 'fr' ? 'Connectez-vous pour soutenir ce créateur.' : 'Sign in to support this creator.') }} />}
          <div className="section-heading"><div><span className="section-kicker">{t.creatorCatalogKicker}</span><h2>{t.creatorStoriesHeading} {creatorName}</h2></div></div>
          <div className="work-grid discovery-grid">{works.filter((work) => work.creator === creatorName).map((work) => <WorkCard key={work.id} work={work} language={language} onOpen={openWork} />)}</div>
        </section>}

        {page === 'reader' && (() => {
          const canControlReader = previewState === 'ready' || previewState === 'demo'
          const totalReaderPages = previewState === 'demo' ? 3 : previewPages.length
          const chapterLabel = `${t.chapter} ${readerChapterNumber}`
          const normalizedTitle = readerChapterTitle.trim()
          const showChapterSubtitle = normalizedTitle && normalizedTitle.toLowerCase() !== chapterLabel.toLowerCase() && normalizedTitle.toLowerCase() !== `chapitre ${readerChapterNumber}` && normalizedTitle.toLowerCase() !== `chapter ${readerChapterNumber}`
          const demoPanels = [
            { num: 1, cls: 'panel-one', visual: <span className="panel-moon" />, textCls: 'panel-caption', text: selected.description || t.demoPanelOne },
            { num: 2, cls: 'panel-two', visual: <span className="panel-figure" />, textCls: 'panel-dialogue', text: t.demoPanelTwo },
            { num: 3, cls: 'panel-three', visual: <span className="panel-window" />, textCls: 'panel-dialogue', text: t.demoPanelThree },
          ]
          return (
          <section className="reader-page" style={{ '--reader-text-scale': readerTextScale } as CSSProperties}>
            <button className="back-link" onClick={leaveReader}><ArrowLeft size={15} />{selected.title}</button>
            <div className="reader-title">
              <span className="section-kicker">{previewAccess === 'purchased' ? t.purchasedReading : previewAccess === 'pass' ? t.passReading : t.readerPreview} · {chapterLabel.toUpperCase()}{showChapterSubtitle ? ' · ' + normalizedTitle : ''}</span>
              <h1>{selected.title}</h1>
              <p>{offlineMode ? t.offlineInfo : previewAccess === 'purchased' ? t.purchasedInfo : previewAccess === 'pass' ? t.passInfo : t.readerNote}</p>
            </div>
            {canControlReader && <div className="reader-mode-switch" role="group" aria-label={t.readMode}>
              <button type="button" className={readerMode === 'vertical' && !dataSaver ? 'active' : ''} aria-pressed={readerMode === 'vertical' && !dataSaver} onClick={() => { setDataSaver(false); setReaderMode('vertical'); try { window.localStorage.setItem('tchitchavi.reader-data-saver', 'false') } catch { /* Keep this choice for the current visit. */ } }}>{t.verticalScroll}</button>
              <button type="button" className={readerMode === 'page' && dataSaver ? 'active' : ''} aria-pressed={readerMode === 'page' && dataSaver} onClick={() => { setDataSaver(true); setReaderMode('page'); setReaderPageNumber((number) => Math.min(Math.max(1, number), Math.max(1, totalReaderPages))); try { window.localStorage.setItem('tchitchavi.reader-data-saver', 'true') } catch { /* Keep this choice for the current visit. */ } }}>{t.dataSaving}</button>
            </div>}
            {canControlReader && <div className="reader-text-size" role="group" aria-label={t.textSize}>
              <span>{t.textSize}</span>
              {[t.normalText, t.largerText, t.largestText].map((label, index) => { const scale = [1, 1.15, 1.3][index]; return <button key={scale} type="button" aria-label={label} aria-pressed={readerTextScale === scale} onClick={() => { setReaderTextScale(scale); try { window.localStorage.setItem('tchitchavi.reader-text-scale', String(scale)) } catch { /* Keep the preference for this visit. */ } }}>A{index === 0 ? '·' : index === 1 ? '+' : '++'}</button> })}
            </div>}
            {canControlReader && selected.reader_effect && selected.reader_effect !== 'none' && <label className="reader-effects-toggle"><input type="checkbox" checked={readerEffectsEnabled} onChange={(event) => { setReaderEffectsEnabled(event.target.checked); try { window.localStorage.setItem('tchitchavi.reader-effects', String(event.target.checked)) } catch { /* Keep the choice for this visit. */ } }} /> {t.creatorEffects}</label>}
            <div className="reader-page-art" aria-live="polite">
              {previewState === 'loading' && <div className="preview-message">{t.loading}</div>}
              {previewState === 'error' && (
                <div className="preview-message" role="alert">
                  <p>{previewErrorMessage || t.previewError}</p>
                  <button className="button-outline" onClick={() => void openPreview()}>{t.retry}</button>
                </div>
              )}
              {previewState === 'ready' && previewPages.filter((page) => readerMode === 'vertical' || page.page_number === readerPageNumber).map((page) => (
                <div className={'signed-preview-wrap' + (readerMode === 'page' && readerEffectsEnabled ? ' reader-effect-' + (selected.reader_effect ?? 'none') : '')} key={page.page_number}>
                  <img data-reader-page={page.page_number} className="signed-preview-page" src={page.signed_url} alt={selected.title + ', page ' + page.page_number} loading={readerMode === 'page' ? 'eager' : 'lazy'} referrerPolicy="no-referrer" />
                  {(previewAccess === 'purchased' || previewAccess === 'pass') && previewWatermarkId && <span className="signed-page-watermark" aria-hidden="true">{previewWatermarkId}</span>}
                </div>
              ))}
              {previewState === 'demo' && (
                <div className="preview-panels">
                  {demoPanels.filter((panel) => readerMode === 'vertical' || panel.num === readerPageNumber).map((panel) => (
                    <div key={panel.num} data-reader-page={panel.num} className={'reader-panel ' + panel.cls + (readerMode === 'page' && readerEffectsEnabled ? ' reader-effect-' + (selected.reader_effect ?? 'none') : '')}>{panel.visual}<span className={panel.textCls}>{panel.text}</span></div>
                  ))}
                </div>
              )}
            </div>
            {readerTranslation.length > 0 && <section className="reader-translation"><span className="section-kicker">{language === 'fr' ? 'TRADUCTION VALIDÉE' : 'REVIEWED TRANSLATION'}</span><h2>{language === 'fr' ? 'Les bulles' : 'Speech bubbles'}</h2><ol>{readerTranslation.map((segment, index) => <li key={`${index}:${segment}`}>{segment}</li>)}</ol></section>}
            <div className="reader-controls">
              <span>{offlineMode ? t.offlineReading : previewState === 'demo' ? t.demoPreview : (previewAccess === 'purchased' ? t.purchaseConfirmed : previewAccess === 'pass' ? t.passActive : t.preview) + ' · ' + previewPages.length + ' ' + t.pagesCount}{progressMessage && <small className="progress-status" role="status">{progressMessage}</small>}</span>
              {canControlReader && readerMode === 'page' && <div className="reader-pager"><button type="button" aria-label={t.previousPage} onClick={() => setReaderPageNumber((number) => Math.max(1, number - 1))} disabled={readerPageNumber <= 1}><ChevronLeft size={17} /></button><span>{t.pageWord} {readerPageNumber} / {totalReaderPages}</span><button type="button" aria-label={t.nextPage} onClick={() => setReaderPageNumber((number) => Math.min(totalReaderPages, number + 1))} disabled={readerPageNumber >= totalReaderPages}><ChevronRightIcon size={17} /></button></div>}
              {previewState !== 'loading' && previewState !== 'error' && <button className="button-primary" onClick={leaveReader}>{t.previewEnd}<ArrowRight size={16} /></button>}
            </div>
          </section>
          )
        })()}

        {page === 'trust' && <TrustCenter language={language} topic={trustTopic} onBack={goHome} />}

        {page === 'account' && <section className="account-page">
          <a className="back-link" href="/" onClick={(event) => followInternalLink(event, goHome)}><ArrowLeft size={15} /> {t.home}</a>
          <div className="account-card">
            <span className="section-kicker">{t.accountEyebrow}</span>
            {user && passwordRecovery ? <>
              <h1>{t.resetHeading}</h1>
              <p className="account-intro">{t.resetIntro}</p>
              <form className="auth-form" onSubmit={(event) => void submitAuth(event)}>
                <label>{t.newPassword}<input required type="password" minLength={8} maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete="new-password" /></label>
                {authError && <p className="auth-error" role="alert">{authError}</p>}{authMessage && <p className="auth-message" role="status">{authMessage}</p>}
                <button className="button-primary" type="submit" disabled={authBusy}>{authBusy ? t.save : t.savePassword} <ArrowRight size={16} /></button>
              </form>
            </> : user ? <>
              <h1>{t.welcomeBack}</h1>
              <p className="account-intro">{t.connectedWith} <strong>{user.email}</strong>. {t.purchasesBelong}</p>
              <ReadingPass userId={user.id} language={language} />
              {authClient && <ReaderReferralPanel userId={user.id} language={language} />}
              {authClient && <ReaderProfileSettings key={user.id} userId={user.id} language={language} onOpen={openReaderPublicProfile} />}
              {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
              <div className="library-block">
                <h2>{t.libraryHeading}</h2>
                {libraryBusy ? <p className="account-intro" aria-live="polite">{t.loadingLibrary}</p>
                  : libraryError ? <p className="auth-error" role="alert">{t.libraryLoadError}</p>
                    : library.length ? <ul>{library.map((entry) => <li key={entry.id}><strong>{entry.title}</strong><span>{t.fromLabel} {entry.creator_name}</span>{entry.progress_percent !== null && <span>{t.pageProgress} {entry.page_number} · {Math.round(entry.progress_percent)} %</span>}<button className="library-open" onClick={() => resumeLibraryEntry(entry)}>{entry.progress_percent ? t.resumeReading : t.openWork} <ArrowRight size={14} /></button></li>)}</ul>
                      : <div className="auth-notice">{t.emptyLibrary}</div>}
              </div>
              <div className="library-block">
                <h2>{t.preorders}</h2>
                {libraryBusy ? <p className="account-intro" aria-live="polite">{t.loadingPreorders}</p>
                  : readerPreorders.length ? <ul>{readerPreorders.map((preorder) => <li key={preorder.id}><strong>{preorder.work_title}</strong><span>{preorder.status === 'fulfilled' ? t.preorderFulfilled : preorder.status === 'paid' ? t.preorderProcessing : t.preorderStatus + ' ' + preorder.status}</span><span>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: preorder.currency }).format(preorder.amount)} · {t.simulatedNoCharge}</span></li>)}</ul>
                    : <div className="auth-notice">{t.noPreorders}</div>}
              </div>
              {authClient && <ReaderDevices userId={user.id} language={language} />}
              {authClient && <ReaderNotifications userId={user.id} works={works} language={language} onOpen={(work, chapterId) => openWork(work, 1, chapterId)} />}
              {authClient && <ReaderOfflineDownloads userId={user.id} language={language} onOpen={(chapterId) => void openOfflineChapter(chapterId)} />}
              {offlineStatus && <p className="auth-message offline-status" role="status">{offlineStatus}</p>}
              <section className="reader-collections">
                <div className="library-block">
                  <h2>{t.favouritesHeading}</h2>
                  {libraryBusy ? <p className="account-intro" aria-live="polite">{t.loadingFavourites}</p>
                    : favoriteWorks.length ? <ul>{favoriteWorks.map((work) => <li key={work.id}><strong>{work.title}</strong><span>{t.fromLabel} {work.creator} · {countryLabels[language][work.country] ?? work.country}</span><div className="collection-actions"><button className="library-open" onClick={() => openWork(work)}>{t.openWork} <ArrowRight size={14} /></button><button className="collection-remove" onClick={() => void deleteFavorite(work.id)} disabled={collectionBusy}>{t.removeFavourite}</button></div></li>)}</ul>
                      : <div className="auth-notice">{t.emptyFavourites}</div>}
                </div>
                <div className="library-block">
                  <h2>{t.shelvesHeading}</h2>
                  <form className="collection-form" onSubmit={(event) => void submitShelf(event)}>
                    <label htmlFor="new-shelf-name">{t.newShelfName}</label><div><input id="new-shelf-name" required minLength={1} maxLength={80} value={newShelfName} onChange={(event) => setNewShelfName(event.target.value)} placeholder={t.shelfPlaceholder} /><button className="button-outline" type="submit" disabled={collectionBusy || !newShelfName.trim()}>{collectionBusy ? t.saving : t.create}</button></div>
                  </form>
                  {readerShelves.length > 0 && <form className="collection-form" onSubmit={(event) => void submitShelfWork(event)}>
                    <label htmlFor="shelf-target">{t.addWorkToShelf}</label><div className="creator-form-row"><select id="shelf-target" required value={shelfTarget} onChange={(event) => setShelfTarget(event.target.value)}><option value="">{t.chooseShelf}</option>{readerShelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}</select><select aria-label={t.chooseWork} required value={shelfWorkTarget} onChange={(event) => setShelfWorkTarget(event.target.value)}><option value="">{t.chooseWork}</option>{works.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></div><button className="button-outline" type="submit" disabled={collectionBusy || !shelfTarget || !shelfWorkTarget}>{t.addToShelf}</button>
                  </form>}
                  {readerShelves.map((shelf) => <section className="shelf-card" key={shelf.id}><div className="shelf-heading"><h3>{shelf.name}</h3><div><button className="button-outline" onClick={() => void toggleShelfSharing(shelf)} disabled={collectionBusy}>{shelf.is_public ? t.makePrivate : t.shareList}</button>{shelf.is_public && <button className="filter-reset" onClick={() => openSharedShelf(shelf.id)}>{t.openPublicPage}</button>}</div></div>{shelf.is_public && <p className="shelf-public-note">{t.shelfVisible}</p>}{shelf.works.length ? <ul>{shelf.works.map((work) => <li key={work.id}><span>{work.title} · {work.creator}</span><button className="collection-remove" onClick={() => void deleteShelfWork(shelf.id, work.id)} disabled={collectionBusy}>{t.remove}</button></li>)}</ul> : <p className="account-intro">{t.emptyShelf}</p>}</section>)}
                </div>
                {collectionMessage && <p className="auth-message" role="status">{collectionMessage}</p>}
              </section>
              <section className="creator-studio">
                <span className="section-kicker">{t.creatorSection}</span><h2>{t.creatorSpace}</h2>
                {creatorLoadState === 'loading' ? <p className="account-intro" aria-live="polite">{t.loadingCreator}</p>
                  : creatorLoadState === 'error' ? <p className="auth-error" role="alert">{t.creatorLoadError}</p>
                    : creatorLoadState === 'none' ? <form className="auth-form" onSubmit={(event) => void submitCreatorProfile(event)}>
                      <p className="account-intro">{t.creatorIntro}</p>
                      <label>{t.publicName}<input required maxLength={100} value={creatorFormName} onChange={(event) => setCreatorFormName(event.target.value)} /></label>
                      <label>{language === 'fr' ? 'Pays' : 'Country'}<input required maxLength={80} value={creatorFormCountry} onChange={(event) => setCreatorFormCountry(event.target.value)} placeholder={language === 'fr' ? 'Ex. Bénin, Sénégal, Côte d’Ivoire…' : 'e.g. Benin, Senegal, Côte d’Ivoire…'} /></label>
                      <label>{t.biography}<textarea required maxLength={2000} rows={3} value={creatorFormBio} onChange={(event) => setCreatorFormBio(event.target.value)} /></label>
                      <button className="button-primary" type="submit" disabled={creatorFormBusy}>{creatorFormBusy ? t.creating : t.createCreatorProfile} <ArrowRight size={16} /></button>
                    </form> : myCreator && <>
                      <p className="account-intro"><strong>{myCreator.display_name}</strong> · {countryLabels[language][myCreator.country] ?? myCreator.country} · {t.publicProfile} {myCreator.status === 'published' ? 'public' : t.draft.toLowerCase()}</p>
                      <section className="creator-dashboard">
                        <h3>{t.activity}</h3>
                        {creatorMetricsError ? <p className="auth-notice">{t.salesUnavailable}</p> : creatorMetrics && <>
                          <div className="creator-metrics-grid"><article><strong>{creatorMetrics.works_published} / {creatorMetrics.works_total}</strong><span>{t.publishedWorksCount}</span></article><article><strong>{creatorMetrics.paid_sales}</strong><span>{t.confirmedSales}</span></article><article><strong>{creatorMetrics.unique_readers}</strong><span>{t.buyingReaders}</span></article></div>
                          <CreatorAnalytics language={language} />
                          {creatorMetrics.wallets.length ? <div className="creator-wallet-list">{creatorMetrics.wallets.map((wallet) => <article key={wallet.currency}><strong>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.lifetime_earnings))}</strong><span>{t.lifetimeRevenue} · {wallet.currency}</span><small>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.pending_balance))} {t.pending} · {new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.available_balance))} {t.available}</small></article>)}</div> : <p className="account-intro">{t.afterFirstSales}</p>}
                        </>}
                      </section>
                      <CreatorWithdrawals creator={myCreator} metrics={creatorMetrics} language={language} onRequested={async () => {
                        const latest = await fetchCreatorDashboardMetrics()
                        setCreatorMetrics(latest)
                      }} />
                      <CreatorBundles creator={myCreator} works={creatorWorkList} language={language} />
                      {user && <CreatorCurationRequest creatorId={myCreator.id} userId={user.id} works={creatorWorkList} language={language} />}
                      <CreatorResources language={language} />
                      <div className="creator-work-list">{creatorWorkList.length ? creatorWorkList.map((work) => <article key={work.id}><div><strong>{work.title}</strong><span>{work.status === 'published' ? (language === 'fr' ? 'Publiée' : 'Published') : work.preorder_enabled ? (language === 'fr' ? 'Brouillon · précommandes ouvertes' : 'Draft · pre-orders open') : t.draft} · {work.chapter_count} {t.chapters} · {work.page_count} {t.pages}</span></div><ul className="creator-chapter-list">{work.chapters.map((chapter) => <li key={chapter.id}><span>{t.chapter} {chapter.chapter_number} · {chapter.title}{chapter.is_free_preview ? (language === 'fr' ? ' · aperçu gratuit' : ' · free preview') : ''}</span>{chapter.status === 'published' ? <small>{language === 'fr' ? 'Publié' : 'Published'}</small> : <button className="button-outline" onClick={() => void publishChapter(work.id, chapter.id)} disabled={newWorkBusy}>{language === 'fr' ? 'Publier le chapitre' : 'Publish chapter'}</button>}</li>)}</ul></article>) : <p className="auth-notice">{t.noCreatorWorks}</p>}</div>
                      <form className="auth-form creator-work-form" onSubmit={(event) => void submitCreatorWork(event)}>
                        <h3>{t.prepareWork}</h3>
                        <label>{t.title}<input required maxLength={160} value={newWorkTitle} onChange={(event) => setNewWorkTitle(event.target.value)} /></label>
                        <div className="creator-form-row"><label>{t.genre}<select value={newWorkGenre} onChange={(event) => setNewWorkGenre(event.target.value)}>{genres.map((item) => <option key={item} value={item}>{genreLabels[language][item] ?? item}</option>)}</select></label><label>{t.format}<select value={newWorkFormat} onChange={(event) => setNewWorkFormat(event.target.value)}>{formats.map((item) => <option key={item} value={item}>{formatLabels[language][item] ?? item}</option>)}</select></label></div>
                        <div className="creator-form-row"><label>{t.languageLabel}<select value={newWorkLanguage} onChange={(event) => setNewWorkLanguage(event.target.value)}><option>Français</option><option>English</option><option>Français · English</option></select></label><label>{t.basePrice}<input required type="number" min={0} max={1000000} step={1} value={newWorkPrice} onChange={(event) => setNewWorkPrice(Number(event.target.value))} /></label></div>
                        <fieldset className="price-grid"><legend>{t.optionalRegionalPrices}</legend><p>{t.enterCurrencyAmounts}</p>{Object.keys(newWorkRegionalPrices).map((currency) => <label key={currency}>{currency}<input type="number" min={0} max={1000000} step={1} value={newWorkRegionalPrices[currency]} onChange={(event) => setNewWorkRegionalPrices((current) => ({ ...current, [currency]: event.target.value }))} placeholder={t.amount} /></label>)}</fieldset>
                        <label>{t.pageTransition}<select value={newWorkReaderEffect} onChange={(event) => setNewWorkReaderEffect(event.target.value as 'none' | 'fade' | 'slide')}><option value="none">{t.noEffect}</option><option value="fade">{t.gentleFade}</option><option value="slide">{t.gentleSlide}</option></select><small>{t.motionPreference}</small></label>
                        <label className="check-field"><input type="checkbox" checked={newWorkPreorder} disabled={newWorkPrice <= 0} onChange={(event) => setNewWorkPreorder(event.target.checked)} /><span>{t.openPreorders}</span></label>
                        {newWorkPreorder && <p className="account-intro">{t.preorderInfoCreator}</p>}
                        <label>{t.summary}<textarea required maxLength={2000} rows={3} value={newWorkDescription} onChange={(event) => setNewWorkDescription(event.target.value)} /></label>
                        <label>{t.firstChapterPages}<input required type="file" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/avif" multiple disabled={newWorkBusy || newWorkPagesBusy} onChange={(event) => void selectWorkPages(event.target.files)} /><small>{t.chooseImagesOrPdf}</small></label>
                        {newWorkPagesMessage && <p className={newWorkPagesBusy ? 'auth-notice' : newWorkFiles.length ? 'auth-message' : 'auth-error'} role={newWorkPagesBusy || newWorkFiles.length ? 'status' : 'alert'}>{newWorkPagesMessage}</p>}
                        <button className="button-primary" type="submit" disabled={newWorkBusy || newWorkPagesBusy || newWorkFiles.length === 0}>{newWorkBusy ? t.save : t.createDraft} <ArrowRight size={16} /></button>
                      </form>
                      {creatorWorkList.length > 0 && <form className="auth-form creator-work-form" onSubmit={(event) => void submitCreatorChapter(event)}>
                        <h3>{t.addingChapter}</h3>
                        <label>{t.chooseWork}<select required value={newChapterWorkId} onChange={(event) => setNewChapterWorkId(event.target.value)}><option value="">{t.chooseWork}</option>{creatorWorkList.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label>
                        <label>{t.chapterTitle}<input required maxLength={160} value={newChapterTitle} onChange={(event) => setNewChapterTitle(event.target.value)} placeholder={t.chapterPlaceholder} /></label>
                        <label className="check-field"><input type="checkbox" checked={newChapterIsPreview} onChange={(event) => setNewChapterIsPreview(event.target.checked)} /><span>{t.fullFreeChapter}</span></label>
                        {!newChapterIsPreview && <><label>{t.chapterBasePrice}<input required type="number" min={1} max={1000000} step={1} value={newChapterPrice} onChange={(event) => setNewChapterPrice(event.target.value)} /></label><fieldset className="price-grid"><legend>{t.optionalRegionalPrices}</legend><p>{t.independentCurrencyPrices}</p>{Object.keys(newChapterRegionalPrices).map((currency) => <label key={currency}>{currency}<input type="number" min={1} max={1000000} step={1} value={newChapterRegionalPrices[currency]} onChange={(event) => setNewChapterRegionalPrices((current) => ({ ...current, [currency]: event.target.value }))} placeholder={t.amount} /></label>)}</fieldset></>}
                        <label>{t.chapterPages}<input required type="file" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/avif" multiple disabled={newWorkBusy || newChapterPagesBusy} onChange={(event) => void selectChapterPages(event.target.files)} /><small>{t.imagesOrPdf}</small></label>
                        {newChapterPagesMessage && <p className={newChapterPagesBusy ? 'auth-notice' : newChapterFiles.length ? 'auth-message' : 'auth-error'} role={newChapterPagesBusy || newChapterFiles.length ? 'status' : 'alert'}>{newChapterPagesMessage}</p>}
                        <button className="button-primary" type="submit" disabled={newWorkBusy || newChapterPagesBusy || !newChapterWorkId || newChapterFiles.length === 0}>{newWorkBusy ? t.save : t.saveDraft} <ArrowRight size={16} /></button>
                      </form>}
                      <CreatorAIStudio works={creatorWorkList} language={language} />
                    </>}
                {creatorFormMessage && <p className="auth-message" role="status">{creatorFormMessage}</p>}
              </section>
              {user && profileRole === 'admin' && <AdminModeration language={language} />}
              <button className="button-primary" onClick={async () => { await signOut(); setUser(null); setAuthMessage(language === 'fr' ? 'Vous êtes déconnecté.' : 'You are signed out.') }}>{language === 'fr' ? 'Se déconnecter' : 'Sign out'} <ArrowRight size={16} /></button>
            </> : <>
              <h1>{authMode === 'forgot' ? t.forgotHeading : authMode === 'signup' ? t.signupHeading : t.signinHeading}</h1>
              <p className="account-intro">{authClient ? authMode === 'forgot' ? t.forgotIntro : t.signinIntro : t.noBackendIntro}</p>
              {!authClient ? <div className="auth-notice" role="status">{t.noBackendMessage}</div> : <form className="auth-form" onSubmit={(event) => void submitAuth(event)}>
                {authMode === 'signup' && <label>{t.displayName}<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" /></label>}
                <label>{t.emailAddress}<input required type="email" maxLength={254} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} autoComplete="email" /></label>
                {authMode !== 'forgot' && <label>{t.password}<input required type="password" minLength={8} maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} /></label>}
                {authError && <p className="auth-error" role="alert">{authError}</p>}
                {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
                <button className="button-primary" type="submit" disabled={authBusy}>{authBusy ? t.wait : authMode === 'forgot' ? t.sendReset : authMode === 'signin' ? t.signIn : t.createAccount} <ArrowRight size={16} /></button>
                {authMode === 'signin' && <button className="auth-switch" type="button" onClick={() => { setAuthMode('forgot'); setAuthError(''); setAuthMessage('') }}>{t.forgotPassword}</button>}
                <button className="auth-switch" type="button" onClick={() => { setAuthMode(authMode === 'signin' || authMode === 'forgot' ? 'signup' : 'signin'); setAuthError(''); setAuthMessage('') }}>{authMode === 'signup' ? t.alreadyAccount : t.noAccount}</button>
              </form>}
            </>}
          </div>
        </section>}
      </main>

      <footer className="site-footer"><div className="footer-main"><a className="brand footer-brand" href="/" onClick={(event) => followInternalLink(event, goHome)}><span className="brand-symbol"><span /></span><span>Tchitchavi<span className="brand-period">.</span></span></a><p>{t.footer}</p><span>{t.footerNote}</span><small>{t.footerOperator}</small></div><div className="footer-links"><span>{t.footerExplore}</span><a href="/decouvrir" onClick={(event) => followInternalLink(event, goDiscover)}>{t.footerAllWorks}</a><a href="/decouvrir#genre-filter" onClick={(event) => followInternalLink(event, goDiscoverGenres)}>{t.footerGenres}</a><a href="/#creators" onClick={(event) => followInternalLink(event, () => goHomeSection('creators'))}>{t.footerApproach}</a></div><div className="footer-links"><span>{t.footerTrust}</span>{(['terms', 'refunds', 'privacy', 'cookies', 'content', 'copyright', 'creator'] as TrustTopic[]).map((topic) => <a key={topic} href={trustPaths[topic]} onClick={(event) => followInternalLink(event, () => openTrust(topic))}>{t[trustFooterLabels[topic]]}</a>)}</div><div className="footer-bottom"><span>© Tchitchavi 2026 · {language === 'fr' ? 'Prototype de démonstration' : 'Demo prototype'}</span><span>{language === 'fr' ? 'Ancré au Bénin · Afrique de l’Ouest (zone FCFA)' : 'Anchored in Benin · West Africa (CFA franc zone)'} <span className="footer-spark">✳</span></span></div></footer>
      <button className="floating-search" aria-label={t.searchWork} onClick={goDiscover}><Search size={18} /></button>
      <Analytics />
    </div>
  )
}

export default App
