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

/** Accent- and case-insensitive search normalizer */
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
  heroKicker: 'Série à la une · Afrocomics',
  heroReadPreview: 'Lire l’aperçu gratuit',
  heroReadNow: 'Lire ce chapitre',
  heroViewWork: 'Voir tous les chapitres',
  heroSpotlightLabel: 'Sélection éditoriale',
  heroSelectSeries: 'Choisir une série à la une',
  genresHeading: 'Parcourir par genre',
  genresSub: 'Choisissez un genre pour filtrer les séries publiées.',
  trendingKicker: 'Tendances',
  trendingTitle: 'Séries les plus lues',
  trendingSub: 'Les chapitres qui réunissent le plus de lecteurs en ce moment.',
  latestKicker: 'Nouveautés',
  latestTitle: 'Nouveaux chapitres en ligne',
  latestSub: 'Les dernières parutions publiées par les auteurs.',
  seeFullCatalog: 'Voir tout le catalogue',
  creatorsKicker: 'Créateurs',
  creatorsTitle: 'Les auteurs publiés',
  creatorsSub: 'Retrouvez chaque créateur et suivez ses prochaines sorties.',
  seeAllCreators: 'Voir tous les créateurs',
  creatorsPageTitle: 'Auteurs et studios',
  creatorsPageSub: 'Recherchez un créateur par nom ou par genre pour suivre ses séries.',
  creatorsSearchPlaceholder: 'Nom d’auteur, studio ou genre',
  backCreators: 'Retour aux créateurs',
  creatorWorkSingular: 'série',
  creatorWorksPlural: 'séries',
  publishBannerKicker: 'Espace créateur',
  publishBannerTitle: 'Publiez votre Chapitre 1 et partagez votre lien de vente',
  publishBannerSub:
    'Fixez le prix de chaque épisode en F CFA, € ou $, offrez 2 planches d’aperçu si vous le souhaitez et laissez vos lecteurs lire directement sur le site sans PDF piratable.',
  publishCta: 'Ouvrir mon espace créateur',
  discoverKicker: 'Catalogue',
  discoverTitle: 'Rechercher une BD',
  discoverSub: 'Filtrez les séries publiées par titre, auteur, genre ou tarif.',
  searchPlaceholder: 'Titre, auteur ou genre',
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
  clearFilters: 'Effacer les filtres',
  emptyTitle: 'Aucune série ne correspond à cette recherche',
  emptyBody: 'Essayez un autre mot-clé ou effacez vos filtres pour afficher tout le catalogue.',
  backCatalog: 'Retour à la recherche',
  quickPreview: 'Voir les chapitres',
  freeBadge: 'Gratuit',
  unlockedBadge: 'Acheté',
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
  similarKicker: 'Dans le même genre',
  similarWorksTitle: 'Autres séries à lire',
  checkoutTitle: 'Acheter ce chapitre',
  checkoutCurrency: 'Devise de règlement',
  checkoutChannel: 'Moyen de paiement',
  checkoutCancel: 'Annuler',
  readerBack: 'Retour',
  readerModeScroll: 'Défilement',
  readerModePage: 'Page par page',
  readerPrevPage: 'Précédente',
  readerNextPage: 'Suivante',
  readerEndKicker: 'Fin de l’aperçu',
  readerEndTitle: 'Débloquer la suite de ce chapitre',
  readerEndBody: 'Achetez ce chapitre pour lire toutes ses planches dans votre compte et soutenir son auteur.',
  readerEndUnlockedTitle: 'Fin du chapitre',
  readerEndUnlockedBody: 'Vous avez atteint la dernière planche disponible pour cette série.',
  libraryTitle: 'Ma Bibliothèque',
  librarySub: 'Vos lectures en cours, vos chapitres achetés, vos favoris et les auteurs que vous suivez.',
  libraryAccountNotice:
    'Connectez-vous pour synchroniser vos chapitres achetés, vos favoris et votre progression sur téléphone et ordinateur.',
  libraryTabContinue: 'En cours',
  libraryTabUnlocked: 'Achetés',
  libraryTabFavorites: 'Favoris',
  libraryTabFollowing: 'Créateurs suivis',
  libraryEmptyContinue: 'Aucune lecture en cours. Ouvrez une série publiée pour commencer.',
  libraryEmptyUnlocked: 'Aucun chapitre acheté dans ce compte pour le moment.',
  libraryEmptyFavorites: 'Aucun favori enregistré pour le moment.',
  libraryEmptyFollowing: 'Vous ne suivez encore aucun créateur.',
  libraryExploreBtn: 'Rechercher une BD',
  creatorProfileKicker: 'Profil créateur',
  creatorFollow: 'Suivre',
  creatorFollowing: 'Suivi',
  creatorWorksHeading: 'Séries publiées',
  footerTagline: 'Vente et lecture de bandes dessinées chapitre par chapitre, directement dans le navigateur.',
  footerExplore: 'Navigation',
  footerInfo: 'Informations légales',
  footerLegal: 'Mentions légales',
  footerTerms: 'Conditions d’utilisation (CGU)',
  footerRefunds: 'Vente & remboursements (CGV)',
  footerPrivacy: 'Données & confidentialité',
  footerCookies: 'Cookies & stockage local',
  footerContent: 'Règles de contenu',
  footerCopyright: 'Droits d’auteur',
  footerCreatorGuide: 'Conditions créateurs',
  footerOperatorNote: 'Afrocomics est édité par Web Label.',
  notFoundKicker: '404',
  notFoundTitle: 'Cette page est introuvable',
  notFoundBody: 'Le lien suivi n’existe plus ou a été déplacé.',
  notFoundHome: 'Retour à l’accueil',
} as const
