export type FaqItem = {
  id: string
  question: string
  answer: string
}

export const HOME_LAUNCH_COPY = {
  eyebrow: 'AFROCOMICS · ÉDITÉ PAR WEB LABEL',
  headline: 'Vendez votre BD chapitre par chapitre, lue directement sur le site',
  subheadline:
    'Importez vos images ou votre PDF, fixez votre prix en F CFA, € ou $, puis partagez un lien de vente prêt pour vos réseaux. Vos lecteurs lisent dans le navigateur, sans fichier PDF qui tourne sur WhatsApp.',
  primaryCta: 'Créer mon premier chapitre',
  secondaryCta: 'Voir les conditions créateurs',
  reassurance: 'Inscription gratuite · 100 % de vos droits d’auteur conservés · Prix modifiable à tout moment',
  pillars: [
    {
      title: 'Un lien de vente direct par chapitre',
      body: 'Publiez dès le Chapitre 1 à votre prix en F CFA, € ou $, puis collez le lien dans vos publicités Facebook, TikTok, Instagram ou WhatsApp.',
    },
    {
      title: 'Lecture dans le navigateur, zéro PDF téléchargeable',
      body: 'Vos planches s’ouvrent en défilement vertical ou page par page sur téléphone et ordinateur, avec un accès temporaire signé de 90 secondes pour limiter le partage non autorisé.',
    },
    {
      title: 'Une seule relecture Web Label par série',
      body: 'Web Label vérifie votre série avant sa première mise en ligne publique. Vos épisodes suivants et ajustements de tarif paraissent ensuite directement.',
    },
  ],
  faqKicker: 'QUESTIONS FRÉQUENTES',
  faqTitle: 'Les réponses avant de publier ou d’acheter',
  faqSub: 'Tout ce qui change pour vendre vos planches et lire des BD sans abonnement imposé.',
} as const

export const HOME_FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'vendre-chapitre-par-chapitre',
    question: 'Comment vendre une BD chapitre par chapitre sur Afrocomics ?',
    answer:
      'Créez un compte gratuit, importez vos planches en images (JPG, PNG, WebP) ou en PDF, fixez votre prix en F CFA, € ou $, puis soumettez votre série. Après la première validation Web Label, chaque chapitre publié génère un lien de vente direct à partager sur vos réseaux et publicités.',
  },
  {
    id: 'difference-avec-pdf-whatsapp',
    question: 'Quelle est la différence avec la vente d’un fichier PDF classique ?',
    answer:
      'Vos lecteurs lisent vos planches directement dans leur navigateur, sur téléphone comme sur ordinateur, sans recevoir de fichier PDF téléchargeable qui circule sur WhatsApp. Ils enchaînent naturellement du Chapitre 1 aux épisodes suivants depuis leur compte.',
  },
  {
    id: 'sans-abonnement-ni-pieces',
    question: 'Les lecteurs doivent-ils prendre un abonnement ou acheter des pièces ?',
    answer:
      'Non. Il n’y a ni abonnement imposé ni système de pièces virtuelles. Chaque lecteur achète uniquement le chapitre qui l’intéresse, au prix décidé par l’auteur, et conserve l’accès à ce chapitre dans sa Bibliothèque Afrocomics.',
  },
  {
    id: 'import-pdf-doubles-pages',
    question: 'Puis-je importer un PDF déjà monté avec des doubles pages paysage ?',
    answer:
      'Oui. L’éditeur accepte un fichier PDF jusqu’à 30 Mo (40 planches par chapitre) et découpe automatiquement les doubles pages paysage en deux planches verticales lisibles sur écran de téléphone.',
  },
  {
    id: 'modifier-prix-apres-publication',
    question: 'Puis-je modifier le prix d’un chapitre après sa mise en ligne ?',
    answer:
      'Oui, à tout moment et sans plafond. Vous pouvez ajuster votre tarif selon vos coûts de production ou lancer une offre temporaire directement depuis votre espace créateur, sans repasser en modération. Les lecteurs ayant déjà payé gardent leur accès.',
  },
  {
    id: 'droits-auteur-createur',
    question: 'Quels droits conserve le créateur sur ses bandes dessinées ?',
    answer:
      'Vous conservez 100 % de vos droits d’auteur sur vos scénarios, dessins et personnages. Web Label ne demande aucune exclusivité : vous pouvez retirer une série du catalogue public quand vous le souhaitez, tout en maintenant l’accès des acheteurs existants.',
  },
] as const

export const CREATOR_RULES_COPY = {
  kicker: 'GUIDE CRÉATEURS · WEB LABEL',
  title: 'Publiez votre BD chapitre par chapitre et gardez le contrôle de vos ventes',
  subtitle:
    'Sortez votre Chapitre 1 dès qu’il est prêt, fixez son tarif en F CFA, € ou $, puis partagez un lien de vente direct où vos lecteurs lisent vos planches sans télécharger de PDF.',
  reassurance: 'Compte créateur gratuit · Aucune exclusivité demandée · 1re validation unique par série',
  primaryCta: 'Créer ma première série',
  cards: [
    {
      title: '1. Prix libre et lien de vente dédié par chapitre',
      body: 'Définissez un chapitre gratuit d’appel ou un prix libre en F CFA, € ou $, sans plafond ni pack de pièces. Chaque épisode publié possède sa propre page de vente prête pour vos campagnes Facebook, TikTok, Instagram ou WhatsApp.',
    },
    {
      title: '2. Import d’images ou de PDF prêt pour mobile',
      body: 'Déposez vos planches en JPG, PNG, WebP ou importez un PDF jusqu’à 30 Mo (40 pages max par chapitre). Les doubles pages paysage sont coupées automatiquement en deux planches verticales, avec l’option d’offrir 2 planches d’aperçu gratuit.',
    },
    {
      title: '3. Continuité de série et tarifs modifiables à tout moment',
      body: 'Lancez votre Chapitre 1 pour tester l’intérêt de votre audience, puis ajoutez les Chapitres 2, 3 et suivants à votre rythme. Vos lecteurs passent d’un épisode au suivant sur le même lien de série, et vous ajustez vos prix quand vous le décidez.',
    },
    {
      title: '4. Contrôle qualité Web Label uniquement à la 1re parution',
      body: 'Avant la première mise en ligne publique d’une série, l’équipe Web Label vérifie la netteté des planches, la cohérence de la fiche et la sincérité de l’offre. Une fois votre série approuvée, vos épisodes suivants et mises à jour tarifaires paraissent directement.',
    },
  ],
  faqTitle: 'Questions pratiques avant de publier',
} as const

export const CREATOR_RULES_FAQ: readonly FaqItem[] = [
  HOME_FAQ_ITEMS[0],
  HOME_FAQ_ITEMS[3],
  HOME_FAQ_ITEMS[4],
  HOME_FAQ_ITEMS[5],
] as const

export const CHAPTER_SALES_REASSURANCE = {
  inlineFree: 'Lecture immédiate dans votre navigateur · Sur téléphone et ordinateur · Sans téléchargement',
  inlinePaid: 'Lecture immédiate dans votre navigateur · Un seul règlement, sans abonnement · Accès permanent',
  guarantees: [
    'Lecture sur téléphone et ordinateur (défilement vertical ou page par page)',
    'Achat à l’unité uniquement, sans abonnement ni pièces virtuelles',
    'Chapitre conservé dans votre Bibliothèque Afrocomics après déblocage',
  ],
} as const
