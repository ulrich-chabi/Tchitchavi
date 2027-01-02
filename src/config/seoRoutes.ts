import { CREATOR_RULES_FAQ, HOME_FAQ_ITEMS, type FaqItem } from '../data/marketingContent'

export type StaticSeoRoute = {
  path: string
  title: string
  description: string
  ogType?: 'website' | 'article'
  includeInSitemap: boolean
  changefreq?: 'daily' | 'weekly' | 'monthly'
  priority?: string
  faqItems?: readonly FaqItem[]
  breadcrumbName?: string
}

export const DEFAULT_PUBLIC_ORIGIN = 'https://tchitchavi.vercel.app'

export const STATIC_SEO_ROUTES: readonly StaticSeoRoute[] = [
  {
    path: '/',
    title: 'Afrocomics | Vendez et lisez des BD chapitre par chapitre',
    description:
      'Importez vos images ou PDF, fixez votre prix en F CFA, € ou $ et partagez un lien de vente direct. Lecture dans le navigateur sans PDF piratable.',
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'daily',
    priority: '1.0',
    faqItems: HOME_FAQ_ITEMS,
  },
  {
    path: '/decouvrir',
    title: 'Rechercher une BD | Afrocomics',
    description:
      'Parcourez les bandes dessinées publiées sur Afrocomics par titre, auteur, genre ou tarif, chapitre par chapitre et sans abonnement imposé.',
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'daily',
    priority: '0.9',
    breadcrumbName: 'Rechercher',
  },
  {
    path: '/createurs',
    title: 'Auteurs et studios publiés | Afrocomics',
    description:
      'Découvrez les créateurs et studios indépendants publiés sur Afrocomics, filtrez par genre et suivez leurs prochaines sorties chapitre par chapitre.',
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumbName: 'Créateurs',
  },
  {
    path: '/devenir-createur/regles',
    title: 'Publier et vendre sa BD par chapitre | Afrocomics',
    description:
      '0 F CFA d’abonnement, 10 % fixe par vente, reversement sous 72 h ouvrées. Importez images ou PDF, créez packs, codes promo et Pixels Ads.',
    ogType: 'website',
    includeInSitemap: true,
    changefreq: 'weekly',
    priority: '0.9',
    faqItems: CREATOR_RULES_FAQ,
    breadcrumbName: 'Guide créateurs',
  },
  {
    path: '/mentions-legales',
    title: 'Mentions légales et éditeur Web Label | Afrocomics',
    description:
      'Identification de l’éditeur Web Label, hébergement, propriété intellectuelle et contacts officiels de la plateforme Afrocomics.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Mentions légales',
  },
  {
    path: '/conditions',
    title: 'Conditions générales d’utilisation (CGU) | Afrocomics',
    description:
      'Règles d’accès, comptes utilisateurs, licence de lecture personnelle et continuité d’accès aux chapitres achetés sur Afrocomics.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Conditions d’utilisation',
  },
  {
    path: '/remboursements',
    title: 'Conditions de vente et remboursements (CGV) | Afrocomics',
    description:
      'Vente chapitre par chapitre, devises XOF/EUR/USD, commande en double clic, accès numérique immédiat et politique de remboursement Web Label.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Vente et remboursements',
  },
  {
    path: '/confidentialite',
    title: 'Données personnelles et confidentialité | Afrocomics',
    description:
      'Collecte, hébergement UE, durées de conservation, sécurité et exercice de vos droits APDP (Bénin) et RGPD sur Afrocomics.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Données et confidentialité',
  },
  {
    path: '/cookies',
    title: 'Cookies et stockage local | Afrocomics',
    description:
      'Zéro traceur publicitaire propre sur Afrocomics. Les pixels Meta et TikTok des créateurs ne chargent qu’après accord explicite du visiteur.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Cookies et stockage local',
  },
  {
    path: '/regles-contenu',
    title: 'Règles de contenu et modération Web Label | Afrocomics',
    description:
      'Standards éditoriaux, première validation unique par série, contenus interdits et procédures de recours créateur sur Afrocomics.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Règles de contenu',
  },
  {
    path: '/droits-auteur',
    title: 'Droits d’auteur et signalement | Afrocomics',
    description:
      'Protection OAPI, Convention de Berne et procédure officielle de notification et de retrait en cas d’atteinte aux droits d’auteur.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.4',
    breadcrumbName: 'Droits d’auteur',
  },
  {
    path: '/guide-createurs',
    title: 'Conditions et mandat créateurs | Afrocomics',
    description:
      'Propriété à 100 % des droits d’auteur, liberté tarifaire par chapitre, révisions de prix et conditions applicables aux créateurs Web Label.',
    includeInSitemap: true,
    changefreq: 'monthly',
    priority: '0.5',
    breadcrumbName: 'Conditions créateurs',
  },
] as const

export function findStaticSeoRoute(pathname: string): StaticSeoRoute | undefined {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  return STATIC_SEO_ROUTES.find((entry) => entry.path === normalized)
}

export function buildRouteJsonLd(route: StaticSeoRoute, siteOrigin: string): Record<string, unknown> {
  const base = siteOrigin.replace(/\/+$/, '')
  const canonicalUrl = route.path === '/' ? `${base}/` : `${base}${route.path}`

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name: 'Web Label',
      url: `${base}/`,
      brand: {
        '@type': 'Brand',
        name: 'Afrocomics',
      },
      logo: `${base}/icon-512.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${base}/#website`,
      name: 'Afrocomics',
      url: `${base}/`,
      inLanguage: 'fr',
      publisher: { '@id': `${base}/#organization` },
      description:
        'Plateforme de vente et de lecture de bandes dessinées chapitre par chapitre dans le navigateur, éditée par Web Label.',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${base}/decouvrir?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': route.path === '/decouvrir' || route.path === '/createurs' ? 'CollectionPage' : 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: route.title,
      description: route.description,
      inLanguage: 'fr',
      isPartOf: { '@id': `${base}/#website` },
    },
  ]

  if (route.breadcrumbName && route.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Accueil',
          item: `${base}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: route.breadcrumbName,
          item: canonicalUrl,
        },
      ],
    })
  }

  if (route.faqItems && route.faqItems.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: route.faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}
