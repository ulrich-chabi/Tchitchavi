export type Currency = 'XOF' | 'EUR' | 'USD'

export const GENRES = [
  'Action',
  'Fantasy',
  'Science-fiction',
  'Aventure',
  'Humour',
  'Romance',
] as const

const XOF_PER_EUR = 655.957
const XOF_PER_USD = 605

/**
 * Convert an integer amount stored in ISO-4217 minor units
 * (whole francs for XOF, cents for EUR/USD) from one currency to another.
 */
export function convertMinorAmount(amount: number, from: Currency, to: Currency): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  if (from === to) return Math.round(amount)
  let xof = amount
  if (from === 'EUR') xof = (amount / 100) * XOF_PER_EUR
  else if (from === 'USD') xof = (amount / 100) * XOF_PER_USD

  if (to === 'XOF') return Math.max(1, Math.round(xof / 50) * 50 || Math.round(xof))
  if (to === 'EUR') return Math.max(1, Math.round((xof / XOF_PER_EUR) * 100))
  return Math.max(1, Math.round((xof / XOF_PER_USD) * 100))
}

export function amountToXof(amount: number, currency: Currency): number {
  return convertMinorAmount(amount, currency, 'XOF')
}

export function toMinorUnit(displayValue: number, currency: Currency): number {
  if (!Number.isFinite(displayValue) || displayValue <= 0) return 0
  return currency === 'XOF' ? Math.round(displayValue) : Math.round(displayValue * 100)
}

export function fromMinorUnit(minorAmount: number, currency: Currency): number {
  if (!Number.isFinite(minorAmount) || minorAmount <= 0) return 0
  return currency === 'XOF' ? Math.round(minorAmount) : Math.round(minorAmount) / 100
}

/**
 * Format a chapter/item price from its stored minor amount & source currency
 * (optionally converting into a target display currency).
 */
export function formatChapterPrice(
  minorAmount: number,
  sourceCurrency: Currency = 'XOF',
  displayCurrency?: Currency,
): string {
  if (!Number.isFinite(minorAmount) || minorAmount <= 0) return 'Gratuit'
  const target = displayCurrency ?? sourceCurrency
  const converted = convertMinorAmount(minorAmount, sourceCurrency, target)
  if (target === 'XOF') {
    return `${converted.toLocaleString('fr-FR')} F CFA`
  }
  if (target === 'USD') {
    return `$${(converted / 100).toFixed(2)}`
  }
  return `${(converted / 100).toFixed(2).replace('.', ',')} €`
}

export const formatWorkPrice = (
  amountOrEur: number,
  currency: Currency = 'XOF',
  sourceCurrency: Currency = 'XOF',
): string => {
  if (!Number.isFinite(amountOrEur) || amountOrEur <= 0) return 'Gratuit'
  return formatChapterPrice(amountOrEur, sourceCurrency, currency)
}

/** Accent- and case-insensitive search normalizer (Workflow HBI v2.4) */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export const uiCopy = {
  skipToContent: 'Passer au contenu principal',
  navHome: 'Accueil',
  navSearch: 'Rechercher',
  navCreators: 'Créateurs',
  navLibrary: 'Bibliothèque',
  navPublish: 'Devenir créateur',
  themeToLight: 'Passer au mode clair',
  themeToDark: 'Passer au mode sombre',
  openMenu: 'Menu',
  closeMenu: 'Fermer',
  demoRibbon: 'Produit test N2 · Vente chapitre par chapitre · Backend Supabase temps réel',
  demoTag: 'Démo',
  heroKicker: 'Édition numérique · Récits illustrés',
  heroReadPreview: 'Lire l’aperçu',
  heroReadNow: 'Lire maintenant',
  heroViewWork: 'Voir la série',
  heroSpotlightLabel: 'Sélection éditoriale',
  heroSelectSeries: 'Choisir une série à la une',
  genresHeading: 'Explorer par genre',
  genresSub: 'Choisissez un univers narratif pour parcourir le catalogue',
  trendingKicker: 'Tendances',
  trendingTitle: 'Les titres du moment',
  trendingSub: 'Les séries les plus suivies cette semaine',
  latestKicker: 'Nouveautés',
  latestTitle: 'Dernières sorties',
  latestSub: 'Les nouveaux chapitres et séries ajoutés au catalogue',
  seeFullCatalog: 'Tout parcourir',
  creatorsKicker: 'Créateurs',
  creatorsTitle: 'Les voix derrière les planches',
  creatorsSub: 'Auteurs et illustrateurs publiés sur Afrocomics',
  seeAllCreators: 'Voir tous les créateurs',
  creatorsPageTitle: 'Annuaire des créateurs',
  creatorsPageSub: 'Explorez les auteurs et studios, filtrez par genre et suivez vos univers favoris.',
  creatorsSearchPlaceholder: 'Nom d’auteur, studio, genre',
  backCreators: 'Retour aux créateurs',
  creatorWorkSingular: 'série',
  creatorWorksPlural: 'séries',
  publishBannerKicker: 'Espace créateur',
  publishBannerTitle: 'Vendez vos BD chapitre par chapitre, à votre prix',
  publishBannerSub:
    'Publiez dès votre Chapitre 1, fixez librement le prix de chaque épisode (F CFA, €, $) et partagez votre lien de vente direct sur vos réseaux et campagnes.',
  publishCta: 'Devenir créateur',
  discoverKicker: 'Catalogue',
  discoverTitle: 'Explorer le catalogue',
  discoverSub: 'Trouvez une série par titre, créateur, genre ou tarif',
  searchPlaceholder: 'Titre, auteur, genre',
  allGenres: 'Tous les genres',
  allPrices: 'Tous les prix',
  priceFree: 'Gratuit',
  pricePaidAsc: 'Payant · Prix croissant',
  pricePaidDesc: 'Payant · Prix décroissant',
  sortPopular: 'Populaires',
  sortNewest: 'Nouveautés',
  sortAlpha: 'Alphabétique (A–Z)',
  resultsCountSingular: 'série',
  resultsCountPlural: 'séries',
  clearFilters: 'Réinitialiser',
  emptyTitle: 'Aucun résultat trouvé',
  emptyBody: 'Modifiez votre recherche ou réinitialisez vos filtres pour parcourir tout le catalogue.',
  backCatalog: 'Retour à la recherche',
  quickPreview: 'Voir les chapitres',
  freeBadge: 'Gratuit',
  unlockedBadge: 'Débloqué',
  chaptersWord: 'chapitres',
  chapterSingular: 'chapitre',
  pagesWord: 'planches',
  byWord: 'Par',
  chaptersListTitle: 'Chapitres de la série',
  freeChapterBadge: 'Gratuit',
  lockedChapterBadge: 'Payant',
  unlockedChapterBadge: 'Acheté',
  readNow: 'Lire',
  resumeAtPage: 'Reprendre · Page',
  buyChapter: 'Acheter ce chapitre',
  buyWork: 'Acheter',
  alreadyUnlocked: 'Chapitre acheté',
  addToFavorites: 'Favoris',
  inFavorites: 'En favori',
  similarKicker: 'À découvrir aussi',
  similarWorksTitle: 'Dans le même esprit',
  checkoutTitle: 'Acheter ce chapitre',
  checkoutDemoAlert:
    'Mode Produit Test N2 (Sandbox) : achat de chapitre enregistré sur Supabase sans débit bancaire réel.',
  checkoutCurrency: 'Devise de règlement',
  checkoutChannel: 'Moyen de paiement',
  checkoutConfirm: 'Confirmer l’achat (test N2)',
  checkoutCancel: 'Annuler',
  readerBack: 'Retour',
  readerModeScroll: 'Défilement',
  readerModePage: 'Page par page',
  readerPrevPage: 'Précédente',
  readerNextPage: 'Suivante',
  readerEndKicker: 'Fin de l’aperçu',
  readerEndTitle: 'Débloquer la suite de ce chapitre',
  readerEndBody: 'Achetez ce chapitre pour lire toutes ses planches immédiatement et soutenir son créateur.',
  readerEndUnlockedTitle: 'Fin du chapitre',
  readerEndUnlockedBody: 'Vous avez atteint la dernière planche disponible pour cette série.',
  libraryTitle: 'Ma Bibliothèque',
  librarySub: 'Retrouvez vos lectures en cours, vos chapitres achetés, vos favoris et vos créateurs suivis.',
  libraryDemoNotice:
    'Connectez-vous sur votre compte Afrocomics pour synchroniser vos chapitres achetés, lectures et favoris sur tous vos appareils.',
  libraryTabContinue: 'En cours',
  libraryTabUnlocked: 'Achetés',
  libraryTabFavorites: 'Favoris',
  libraryTabFollowing: 'Créateurs suivis',
  libraryEmptyContinue: 'Aucune lecture en cours. Ouvrez une série pour commencer.',
  libraryEmptyUnlocked: 'Aucun chapitre acheté pour le moment.',
  libraryEmptyFavorites: 'Aucun favori enregistré.',
  libraryEmptyFollowing: 'Vous ne suivez encore aucun créateur.',
  libraryExploreBtn: 'Rechercher une série',
  creatorProfileKicker: 'Profil créateur',
  creatorFollow: 'Suivre',
  creatorFollowing: 'Suivi',
  creatorWorksHeading: 'Séries publiées',
  workVerifiedLabel: 'Vérifié par Web Label',
  footerTagline: 'Plateforme éditoriale dédiée aux récits illustrés et créations vérifiées, vendus chapitre par chapitre.',
  footerExplore: 'Navigation',
  footerInfo: 'Informations',
  footerTerms: 'Conditions d’utilisation',
  footerRefunds: 'Achats & remboursements',
  footerPrivacy: 'Données & confidentialité',
  footerCookies: 'Cookies & stockage local',
  footerContent: 'Règles de contenu',
  footerCopyright: 'Droits d’auteur',
  footerCreatorGuide: 'Guide créateurs',
  footerOperatorNote:
    'Afrocomics est une plateforme éditée par Web Label · Produit Test N2 (mentions légales définitives validées avant ouverture commerciale).',
  notFoundKicker: '404',
  notFoundTitle: 'Page introuvable',
  notFoundBody: 'Cette page n’existe pas ou a été déplacée.',
  notFoundHome: 'Retour à l’accueil',
} as const
