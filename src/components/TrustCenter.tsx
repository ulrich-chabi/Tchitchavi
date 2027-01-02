import { ArrowLeft, Building2, Shield } from 'lucide-react'
import { formatContactChannel, LEGAL_CONFIG } from '../config/legalConfig'
import { followInternalLink, trustPaths, type BackTarget } from '../lib/routing'

export type TrustTopic =
  | 'legal'
  | 'terms'
  | 'refunds'
  | 'privacy'
  | 'cookies'
  | 'content'
  | 'copyright'
  | 'creator'

type LegalSection = {
  heading: string
  paragraphs: string[]
  bullets?: string[]
}

type LegalDocument = {
  shortLabel: string
  title: string
  summary: string
  sections: LegalSection[]
}

const TOPIC_ORDER: TrustTopic[] = [
  'legal',
  'terms',
  'refunds',
  'privacy',
  'cookies',
  'content',
  'copyright',
  'creator',
]

function buildLegalDocuments(): Record<TrustTopic, LegalDocument> {
  const c = LEGAL_CONFIG
  const contactSupport = formatContactChannel(c.contactEmail, 'Support & relation utilisateurs')
  const contactLegal = formatContactChannel(c.legalEmail, 'Affaires juridiques & conformité')
  const contactCopyright = formatContactChannel(c.copyrightEmail, 'Signalement droits d’auteur')
  const contactDpo = formatContactChannel(c.dpoEmail, 'Protection des données personnelles')

  return {
    legal: {
      shortLabel: 'Mentions légales',
      title: 'Mentions légales & Éditeur',
      summary:
        'Informations réglementaires relatives à l’éditeur, à la direction de la publication, à l’hébergement technique et aux responsabilités applicables à la plateforme Afrocomics (Livre IV, articles 306 et suivants de la Loi n° 2017-20 portant Code du numérique en République du Bénin).',
      sections: [
        {
          heading: '1. Éditeur de la plateforme',
          paragraphs: [
            `La plateforme numérique ${c.brandName} est éditée et exploitée par l’entreprise mère ${c.operatorName}.`,
          ],
          bullets: [
            `Entreprise éditrice : ${c.operatorName}`,
            `Marque commerciale : ${c.brandName}`,
            `Forme juridique & juridiction : ${c.legalForm}`,
            `Immatriculation RCCM : ${c.rccm}`,
            `Identifiant Fiscal Unique (IFU) : ${c.ifu}`,
            `Siège social : ${c.registeredAddress}`,
            `Direction de la publication : ${c.publicationDirector}`,
            `Contact général & support : ${contactSupport}`,
            `Contact juridique : ${contactLegal}`,
          ],
        },
        {
          heading: '2. Hébergement et infrastructure technique',
          paragraphs: [
            'L’infrastructure de la plateforme repose sur deux prestataires techniques distincts sélectionnés pour la continuité de service et la sécurité des échanges :',
          ],
          bullets: [
            `Application web & diffusion HTTPS : ${c.hostingFrontend}`,
            `Base de données, authentification & stockage privé des planches : ${c.hostingBackend}`,
          ],
        },
        {
          heading: '3. Propriété intellectuelle de la plateforme',
          paragraphs: [
            `La marque ${c.brandName}, l’emblème graphique « AC », la marque mère ${c.operatorName}, l’architecture logicielle, le design system et les textes institutionnels sont la propriété exclusive de ${c.operatorName} ou de ses ayants droit. Toute reproduction, extraction ou exploitation non autorisée est interdite.`,
            'Les récits illustrés, couvertures, scénarios et planches publiés sur la plateforme demeurent la propriété intellectuelle exclusive de leurs auteurs et studios respectifs.',
          ],
        },
        {
          heading: '4. Statut d’intermédiaire technique & signalement',
          paragraphs: [
            `Pour les œuvres mises en ligne par les créateurs indépendants, ${c.operatorName} agit dans le cadre du régime des prestataires d’hébergement et de plateformes numériques prévu par le Livre IV de la Loi n° 2017-20 portant Code du numérique en République du Bénin (ainsi que les dispositions équivalentes applicables aux utilisateurs résidant dans l’Union européenne).`,
            `Tout contenu manifestement illicite ou portant atteinte aux droits d’un tiers peut être signalé selon la procédure décrite dans la rubrique Droits d’auteur & Retrait (${contactCopyright}).`,
          ],
        },
      ],
    },

    terms: {
      shortLabel: 'CGU',
      title: 'Conditions Générales d’Utilisation (CGU)',
      summary:
        'Règles juridiques encadrant l’accès au site, la création de compte, la lecture sécurisée des œuvres, la publication créateur et la résolution des différends sur Afrocomics.',
      sections: [
        {
          heading: 'Article 1 — Objet et acceptation',
          paragraphs: [
            `Les présentes Conditions Générales d’Utilisation régissent l’accès et l’utilisation de la plateforme ${c.brandName}, éditée par ${c.operatorName}, permettant aux lecteurs de découvrir, lire et acheter des récits illustrés chapitre par chapitre, et aux créateurs de publier et commercialiser leurs séries.`,
            'L’utilisation du service ou la création d’un compte implique l’acceptation pleine et entière des présentes CGU ainsi que de la Politique de confidentialité et des Règles de contenu.',
          ],
        },
        {
          heading: 'Article 2 — Accès au service et comptes utilisateurs',
          paragraphs: [
            'La consultation du catalogue public et la lecture des chapitres ou aperçus gratuits sont librement accessibles. La création d’un compte personnel est requise pour synchroniser une bibliothèque, acheter un chapitre ou accéder à l’Espace Créateur.',
          ],
          bullets: [
            'Capacité juridique : la création d’un compte et tout achat requièrent d’être âgé d’au moins 18 ans ou de disposer de l’autorisation expresse d’un représentant légal.',
            'Exactitude & sécurité : l’utilisateur garantit l’exactitude de son adresse e-mail, maintient la confidentialité de son mot de passe et demeure responsable de toute activité réalisée depuis sa session.',
            'Clôture de compte : chaque utilisateur peut demander la suppression de son compte à tout moment via le support officiel, sous réserve des obligations légales de conservation comptable des transactions.',
          ],
        },
        {
          heading: 'Article 3 — Licence de lecture personnelle (Lecteurs)',
          paragraphs: [
            'L’accès gratuit ou l’achat d’un chapitre confère exclusivement au lecteur une licence personnelle, mondiale, non exclusive, non cessible et non transférable de consultation en ligne via le lecteur sécurisé Afrocomics.',
          ],
          bullets: [
            'Sont strictement interdits : le téléchargement automatisé (scraping), la capture ou recomposition systématique des planches, la redistribution, la revente, la diffusion publique ou le partage commercial d’un compte.',
            'Les planches hébergées dans le stockage privé sont délivrées par liens temporaires signés à durée strictement limitée (90 secondes) ; toute tentative de contournement technique constitue un manquement grave pouvant entraîner la suspension immédiate du compte.',
          ],
        },
        {
          heading: 'Article 4 — Continuité d’accès aux chapitres achetés',
          paragraphs: [
            'Lorsqu’un lecteur acquiert régulièrement un chapitre payant, son droit de lecture est conservé dans son compte même si le créateur retire ultérieurement la série ou le chapitre de la vente publique.',
            'Par exception, un retrait définitif peut intervenir en cas de décision judiciaire, d’injonction administrative ou de contrefaçon avérée ; dans ce cas, le lecteur concerné bénéficie des garanties prévues aux Conditions Générales de Vente.',
          ],
        },
        {
          heading: 'Article 5 — Comportements interdits, sécurité et sanctions',
          paragraphs: [
            'Toute atteinte aux systèmes informatiques de la plateforme (intrusion, déni de service, élévation de privilèges, automatisation abusive, fraude au paiement, usurpation d’identité ou mise en ligne de faux contenus) est strictement prohibée et exposée aux sanctions prévues par le Livre VI du Code du numérique de la République du Bénin.',
            `${c.operatorName} se réserve le droit de suspendre ou résilier sans préavis tout compte en cas de fraude manifeste, de menace pour la sécurité technique ou de manquement répété aux Règles de contenu.`,
          ],
        },
        {
          heading: 'Article 6 — Disponibilité et responsabilité',
          paragraphs: [
            `${c.operatorName} met en œuvre des mesures techniques raisonnables pour assurer l’accessibilité, l’intégrité et la sécurité de la plateforme, dans le cadre d’une obligation de moyens. Des interruptions ponctuelles peuvent survenir pour maintenance, mise à jour de sécurité ou cas de force majeure.`,
            `${c.operatorName} ne saurait être tenue responsable des dommages indirects ou des pannes imputables au réseau de l’utilisateur ou à un prestataire tiers hors de son contrôle raisonnable.`,
          ],
        },
        {
          heading: 'Article 7 — Modification des CGU, droit applicable et juridiction',
          paragraphs: [
            `Les présentes CGU peuvent être actualisées pour refléter les évolutions légales, techniques ou commerciales du service. En cas de modification substantielle, les utilisateurs inscrits sont informés avant l’entrée en vigueur des nouvelles conditions.`,
            `Les présentes CGU sont régies par le droit de la ${c.jurisdictionCountry} (notamment la Loi n° 2017-20 portant Code du numérique et les Actes uniformes OHADA applicables), sans priver les consommateurs résidant dans un autre État (notamment dans l’Union européenne) de la protection des dispositions légales impératives de leur pays de résidence habituelle.`,
            'Avant toute action judiciaire, les parties privilégient une résolution amiable écrite sous 30 jours. À défaut d’accord, tout litige relève des juridictions compétentes de la République du Bénin, sous réserve des règles impératives de compétence territoriale applicables aux consommateurs.',
          ],
        },
      ],
    },

    refunds: {
      shortLabel: 'CGV & Remboursements',
      title: 'Conditions Générales de Vente (CGV), Prix & Remboursements',
      summary:
        'Conditions applicables à l’achat à l’unité des chapitres numériques, au processus de commande, aux paiements sécurisés, au droit de rétractation et aux remboursements.',
      sections: [
        {
          heading: 'Article 1 — Offre commerciale (Chapitre à l’unité & Pack Intégral) & Prix',
          paragraphs: [
            'Chaque série publiée sur Afrocomics est structurée chapitre par chapitre. Le créateur fixe librement pour chaque chapitre un accès gratuit ou un prix unitaire en F CFA (XOF), en Euro (€) ou en Dollar ($), sans système de pièces ni abonnement caché. Lorsque la série compte au moins deux chapitres payants publiés, le créateur peut également proposer un Pack Intégral donnant accès à l’ensemble des chapitres de la série, ainsi que des codes promotionnels vérifiés côté serveur avant règlement.',
            'Les prix affichés avant validation de commande représentent le montant total dû par l’acheteur dans la devise sélectionnée (remise de code promo éventuelle déduite). Lorsque la devise d’affichage diffère de la devise d’origine du chapitre ou du pack, la conversion est indiquée de manière transparente avant paiement.',
          ],
        },
        {
          heading: 'Article 2 — Processus de commande (« double clic »)',
          paragraphs: [
            'Conformément au Livre IV de la Loi n° 2017-20 portant Code du numérique, la validation d’un achat suit un parcours en deux étapes vérifiables :',
          ],
          bullets: [
            'Étape 1 — Vérification : la fenêtre de commande récapitule le titre de la série, le numéro et le titre exact du chapitre, la devise choisie, le prix total et le moyen de paiement.',
            'Étape 2 — Confirmation définitive : l’acheteur confirme explicitement son acceptation des CGV ainsi que sa demande d’accès numérique immédiat avant d’être redirigé vers le prestataire de paiement agréé.',
            'Un chapitre dépourvu de planches publiées ou non publié ne peut jamais être commandé ni facturé.',
          ],
        },
        {
          heading: 'Article 3 — Moyens de paiement et sécurité financière',
          paragraphs: [
            'Les règlements sont traités exclusivement par un prestataire de services de paiement agréé prenant en charge les cartes bancaires internationales (Visa, Mastercard) et, selon la disponibilité géographique, PayPal, Apple Pay et Google Pay.',
            `${c.operatorName} n’a jamais accès aux numéros complets de carte bancaire, dates d’expiration ni cryptogrammes visuels (CVV), qui transitent uniquement de manière chiffrée auprès du prestataire de paiement certifié. Aucun achat n’est validé sans confirmation cryptographique serveur (webhook signé).`,
          ],
        },
        {
          heading: 'Article 4 — Livraison immédiate & Droit de rétractation',
          paragraphs: [
            'L’accès intégral au chapitre acheté est débloqué immédiatement dans le compte lecteur dès réception de la confirmation serveur du paiement, et consultable dans Ma Bibliothèque ainsi que dans l’historique du Compte.',
            'S’agissant d’un contenu numérique fourni sans support matériel dont l’exécution commence immédiatement après paiement, l’acheteur qui consent expressément à cet accès instantané lors de la commande reconnaît expressément renoncer à son droit légal de rétractation dès la mise à disposition du chapitre (conformément aux règles applicables au commerce électronique numérique et à l’article 16 m de la Directive UE 2011/83/UE pour les consommateurs européens).',
          ],
        },
        {
          heading: 'Article 5 — Cas ouvrant droit à remboursement',
          paragraphs: [
            'Nonobstant la renonciation au droit de rétractation sur contenu numérique consommé, un remboursement intégral est accordé sur simple demande vérifiée dans les cas suivants :',
          ],
          bullets: [
            'Double facturation ou débit bancaire confirmé sans déblocage effectif du chapitre dans le compte lecteur.',
            'Défaut technique majeur avéré rendant les planches illisibles ou inaccessibles et non résolu par le support sous 72 heures ouvrées.',
            'Retrait légal du chapitre consécutif à une fraude manifeste ou à une contrefaçon confirmée.',
            `Modalités : toute réclamation doit être transmise sous 14 jours calendaires à ${contactSupport}, accompagnée de l’adresse e-mail du compte et de la référence de transaction. Le remboursement est effectué sur le moyen de paiement d’origine sous 5 à 10 jours ouvrés après validation.`,
          ],
        },
        {
          heading: 'Article 6 — Révisions tarifaires futures',
          paragraphs: [
            'Les créateurs peuvent ajuster librement le prix de leurs chapitres pour les achats futurs (promotion, inflation, évolution de la série). Aucune hausse ou baisse ultérieure ne modifie rétroactivement un achat déjà conclu.',
          ],
        },
      ],
    },

    privacy: {
      shortLabel: 'Confidentialité',
      title: 'Politique de Confidentialité & Données Personnelles',
      summary:
        'Transparence complète sur la collecte, l’utilisation, l’hébergement, la sécurité et vos droits relatifs à vos données personnelles (Livre V de la Loi n° 2017-20 — APDP Bénin & RGPD UE 2016/679).',
      sections: [
        {
          heading: '1. Responsable du traitement & Cadre légal',
          paragraphs: [
            `Le traitement des données personnelles collectées sur ${c.brandName} est placé sous la responsabilité de ${c.operatorName} (${c.registeredAddress}).`,
            `Les traitements sont conçus dans le respect du Livre V de la Loi n° 2017-20 portant Code du numérique en République du Bénin (contrôle de l’Autorité de Protection des Données à caractère Personnel — APDP) et, pour les utilisateurs situés dans l’Espace Économique Européen, du Règlement (UE) 2016/679 (RGPD). ${c.apdpStatus}`,
          ],
        },
        {
          heading: '2. Catégories de données collectées (Principe de minimisation)',
          paragraphs: [
            'Afrocomics applique le principe de minimisation stricte et ne collecte aucune donnée sensible ni aucun profil publicitaire :',
          ],
          bullets: [
            'Compte utilisateur : adresse e-mail, nom affiché, mot de passe chiffré (hashé côté authentification, jamais conservé en clair), rôle applicatif et devise d’affichage préférée.',
            'Activité lecteur : séries mises en favoris, créateurs suivis, progression de lecture (chapitre et numéro de page) et justificatifs de chapitres achetés (montant, devise, date, référence prestataire — zéro coordonnée bancaire conservée).',
            'Activité créateur : fiche profil public, séries, chapitres, couvertures, planches stockées dans le compartiment privé, historique des révisions de prix et notes de modération Web Label.',
            'Sécurité technique : empreintes hachées temporaires (SHA-256) utilisées exclusivement pour prévenir les abus et limiter la fréquence des requêtes.',
          ],
        },
        {
          heading: '3. Finalités et bases légales des traitements',
          paragraphs: [
            'Vos données ne sont jamais vendues ni cédées à des courtiers de données ou régies publicitaires. Chaque traitement repose sur une base légale identifiée :',
          ],
          bullets: [
            'Exécution du contrat : authentification, lecture sécurisée, synchronisation de la bibliothèque, délivrance des chapitres achetés et mise à disposition de l’Espace Créateur.',
            'Obligation légale : conservation des pièces comptables de transaction, lutte anti-fraude et réponses aux demandes légitimes des autorités compétentes.',
            'Intérêt légitime : protection des œuvres contre le téléchargement massif, modération éditoriale anti-arnaque et maintien de la sécurité de la plateforme.',
          ],
        },
        {
          heading: '4. Hébergement, sous-traitants et transferts internationaux',
          paragraphs: [
            `Les comptes, données relationnelles et planches privées sont hébergés sur une infrastructure cloud sécurisée située en Union européenne (${c.hostingBackend}), offrant un niveau de protection reconnu au regard du Livre V du Code du numérique et du RGPD.`,
            `L’interface web statique est distribuée via ${c.hostingFrontend}. Lorsqu’un achat est initié, les seules informations de commande nécessaires sont transmises de manière chiffrée au prestataire de paiement agréé.`,
          ],
        },
        {
          heading: '5. Durées de conservation',
          paragraphs: [
            'Les données sont conservées uniquement pendant la durée nécessaire aux finalités poursuivies :',
          ],
          bullets: [
            'Compte, bibliothèque et brouillons créateurs : pendant toute la durée d’activité du compte, puis suppression ou anonymisation dans un délai maximal de 30 jours suivant la demande de clôture.',
            'Justificatifs d’achats et comptabilité : conservés pendant la durée légale fiscale et comptable applicable (10 ans en zone OHADA et dans l’Union européenne).',
            'Liens signés d’accès aux planches privées : expiration automatique au bout de 90 secondes.',
            'Journaux de limitation anti-abus : purge automatique à courte échéance.',
          ],
        },
        {
          heading: '6. Mesures techniques de sécurité',
          paragraphs: [
            'La sécurité repose sur un chiffrement intégral des échanges en transit (HTTPS / HSTS), une isolation stricte des accès en base de données ligne par ligne (Row-Level Security PostgreSQL), une vérification serveur des autorisations de lecture et de modération, un stockage privé non public pour les planches et des en-têtes HTTP de protection contre les injections (CSP, X-Frame-Options, nosniff).',
          ],
        },
        {
          heading: '7. Vos droits et recours',
          paragraphs: [
            `Conformément au Code du numérique béninois et au RGPD, vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, de portabilité de vos données ainsi que d’un droit d’opposition et de retrait de votre consentement. Pour exercer vos droits, contactez : ${contactDpo}. Une réponse vous est apportée dans un délai maximal de 30 jours.`,
            'Si vous estimez que vos droits ne sont pas respectés après nous avoir contactés, vous pouvez introduire une réclamation auprès de l’APDP (Autorité de Protection des Données à caractère Personnel — République du Bénin) ou, si vous résidez dans l’Union européenne, auprès de votre autorité nationale de contrôle (telle que la CNIL en France).',
          ],
        },
      ],
    },

    cookies: {
      shortLabel: 'Cookies',
      title: 'Politique Cookies & Stockage Local',
      summary:
        'Afrocomics ne dépose aucun traceur publicitaire propre. Les pixels Meta ou TikTok éventuellement configurés par un créateur ne se chargent jamais sans votre consentement explicite préalable.',
      sections: [
        {
          heading: '1. Stockage technique Afrocomics & Pixels créateurs opt-in',
          paragraphs: [
            'La plateforme Afrocomics n’exploite aucun cookie publicitaire tiers ni suivi inter-sites pour son propre compte. Seul le stockage local strictement nécessaire au fonctionnement technique est utilisé par défaut.',
            'Certains créateurs peuvent associer un identifiant Meta Pixel ou TikTok Pixel à leurs pages publiques de séries et chapitres pour mesurer leurs campagnes publicitaires. Sur ces pages uniquement, un bandeau de choix équilibré (Refuser / Accepter) s’affiche : aucun script Meta ou TikTok n’est chargé ni aucun événement transmis tant que vous n’avez pas cliqué sur Accepter.',
          ],
        },
        {
          heading: '2. Inventaire exact du stockage local utilisé',
          paragraphs: [
            'Les seuls éléments enregistrés localement sur votre appareil sont strictement encadrés :',
          ],
          bullets: [
            'Session d’authentification (Supabase Auth) : maintien sécurisé de votre connexion entre les pages.',
            'Préférence visuelle (`afrocomics:theme:v2`) : mémorisation de votre choix entre le mode clair et le mode sombre.',
            'Préférences de lecture : conservation de votre mode de lecture favori (Défilement continu ou Page par page) et de vos marque-pages locaux avant connexion.',
            'Choix pixels créateurs (`afrocomics:creator-pixels-consent:v1`) : mémorisation de votre choix explicite Accepter ou Refuser vis-à-vis des pixels publicitaires configurés par les créateurs.',
          ],
        },
        {
          heading: '3. Contrôle et retrait du consentement',
          paragraphs: [
            'Vous pouvez à tout moment effacer le stockage local depuis les paramètres de votre navigateur afin de réinitialiser votre choix de consentement, votre session ou votre thème. En cas de refus, l’ensemble du site, la lecture et l’achat de chapitres restent intégralement accessibles sans dégradation.',
          ],
        },
      ],
    },

    content: {
      shortLabel: 'Règles de contenu',
      title: 'Règles de Contenu, Qualité & Modération Web Label',
      summary:
        'Standards éditoriaux, contrôle unique Web Label à la première publication, contenus prohibés et procédures de modération garantissant un catalogue fiable pour les lecteurs.',
      sections: [
        {
          heading: '1. Contrôle qualité Web Label à la 1re mise en ligne',
          paragraphs: [
            'Toute nouvelle série créée sur Afrocomics fait l’objet d’une vérification éditoriale et technique par l’équipe Web Label avant sa première mise en ligne publique : lisibilité des planches (images ou PDF), cohérence de la couverture et du synopsis, absence de chapitres vides ou trompeurs et contrôle anti-arnaque.',
            'Une fois la série approuvée une première fois, les chapitres suivants ainsi que les révisions tarifaires paraissent directement, tout en demeurant soumis aux règles ci-dessous et à un contrôle a posteriori en cas de signalement.',
          ],
        },
        {
          heading: '2. Contenus strictement interdits',
          paragraphs: [
            'Sont strictement prohibés sur Afrocomics et exposent l’œuvre à un refus ou retrait immédiat :',
          ],
          bullets: [
            'Plagiat, traduction non autorisée (scantrad illicite) ou publication d’œuvres sans autorisation des titulaires de droits.',
            'Escroquerie, offre trompeuse, pages blanches/répétées artificiellement ou chapitres sans contenu réel destinés à tromper l’acheteur.',
            'Contenus sexuellement explicites ou pornographiques, et tolérance zéro absolue envers toute exploitation ou représentation sexuelle de mineurs (retrait immédiat, clôture de compte et signalement aux autorités compétentes).',
            'Incitation à la haine, à la discrimination, à la violence, apologie du terrorisme, harcèlement, diffamation ou divulgation de données privées d’autrui.',
          ],
        },
        {
          heading: '3. Décisions de modération et recours du créateur',
          paragraphs: [
            'En cas de non-conformité, Web Label transmet une note éditoriale explicite directement dans l’Espace Créateur précisant les corrections attendues. Le créateur peut ajuster ses planches ou sa fiche et soumettre à nouveau son œuvre, ou contester une décision de retrait par écrit auprès de l’équipe éditoriale.',
          ],
        },
      ],
    },

    copyright: {
      shortLabel: 'Droits d’auteur',
      title: 'Droits d’Auteur & Procédure de Retrait (Notice & Takedown)',
      summary:
        'Protection de la propriété littéraire et artistique des auteurs et procédure formelle de signalement et de retrait en cas d’atteinte présumée.',
      sections: [
        {
          heading: '1. Cadre de protection des œuvres',
          paragraphs: [
            'Les bandes dessinées, illustrations, personnages, scénarios et couvertures publiés sur Afrocomics sont protégés au titre de la propriété littéraire et artistique, notamment en vertu de l’Accord de Bangui révisé (OAPI — Annexe VII), de la législation nationale de la République du Bénin sur le droit d’auteur, de la Convention de Berne et des lois internationales applicables.',
            'Chaque créateur garantit expressément détenir l’intégralité des droits nécessaires sur les éléments qu’il met en ligne (dessins, textes, polices commerciales, couvertures) et relève Web Label de toute réclamation découlant d’une publication non autorisée.',
          ],
        },
        {
          heading: '2. Signaler une atteinte aux droits d’auteur',
          paragraphs: [
            `Si vous êtes titulaire de droits (ou mandataire habilité) et constatez qu’une œuvre publiée sur Afrocomics porte atteinte à vos droits, adressez une notification écrite complète à ${contactCopyright} contenant impérativement :`,
          ],
          bullets: [
            'Votre identité complète (nom, qualité, raison sociale le cas échéant) et vos coordonnées permettant de vous répondre.',
            'L’identification précise de l’œuvre originale protégée et toute preuve de titularité ou d’antériorité.',
            'L’URL exacte de la série ou du chapitre litigieux sur Afrocomics.',
            'Une déclaration sur l’honneur attestant de bonne foi que l’utilisation contestée n’est pas autorisée par le titulaire des droits ni par la loi, accompagnée de votre signature (électronique ou manuscrite).',
          ],
        },
        {
          heading: '3. Traitement, retrait conservatoire et contre-notification',
          paragraphs: [
            'Dès réception d’une notification complète et étayée, Web Label procède promptement à la vérification et, en cas d’atteinte manifeste, rend immédiatement inaccessible le contenu litigieux tout en informant le créateur concerné.',
            'Le créateur disposant de justificatifs de droits peut adresser une contre-notification motivée. Les comptes auteurs responsables de violations répétées de droits d’auteur font l’objet d’une résiliation définitive.',
          ],
        },
      ],
    },

    creator: {
      shortLabel: 'Conditions Créateurs',
      title: 'Charte & Conditions Spécifiques Créateurs',
      summary:
        'Cadre contractuel régissant la publication, la licence d’exploitation non exclusive, la liberté tarifaire chapitre par chapitre et le retrait des œuvres par les créateurs.',
      sections: [
        {
          heading: '1. Propriété intégrale et licence non exclusive',
          paragraphs: [
            'Les créateurs conservent 100 % de la propriété intellectuelle et des droits moraux sur leurs séries, personnages et planches. Aucune cession de propriété n’est imposée par Afrocomics.',
            `En publiant une série, le créateur concède uniquement à ${c.operatorName} une licence non exclusive, mondiale et limitée à la durée de mise en ligne, aux seules fins techniques d’hébergement, d’encodage/affichage dans le lecteur sécurisé, de vente à l’unité aux lecteurs et de promotion éditoriale de l’œuvre (couverture, titre, synopsis, extraits d’aperçu autorisés).`,
          ],
        },
        {
          heading: '2. Liberté tarifaire, liens de vente & continuité',
          paragraphs: [
            'Le créateur reste seul décisionnaire du prix de chacun de ses chapitres (gratuit ou payant en F CFA, € ou $, sans plafond imposé), de l’activation éventuelle d’un aperçu gratuit de 2 planches et du rythme de publication de sa série.',
            'Chaque chapitre publié disposant d’au moins une planche génère automatiquement une page et un lien de vente direct que le créateur peut librement partager sur ses réseaux et campagnes publicitaires. Le créateur peut réviser ses prix à tout moment pour les ventes futures, chaque changement étant journalisé dans l’historique tarifaire.',
          ],
        },
        {
          heading: '3. Rémunération, commission et obligations fiscales',
          paragraphs: [
            c.commissionDisclosure,
            'Les modalités de reversement (calendrier, seuil minimal, justificatifs de paiement et lutte anti-blanchiment / KYC exigée par le prestataire financier) sont communiquées avant activation des encaissements. Chaque créateur demeure seul responsable de ses obligations fiscales et sociales dans son pays de résidence.',
          ],
        },
        {
          heading: '4. Retrait volontaire d’une série ou d’un chapitre',
          paragraphs: [
            'Un créateur peut à tout moment repasser un chapitre ou une série entière en brouillon privé afin d’en interrompre la commercialisation publique. Conformément aux CGV, les lecteurs ayant déjà régulièrement acheté un chapitre avant son retrait conservent leur accès de lecture personnel.',
          ],
        },
      ],
    },
  }
}

type TrustCenterProps = {
  topic: TrustTopic
  back: BackTarget
  onSelectTopic: (topic: TrustTopic) => void
}

export function TrustCenter({ topic, back, onSelectTopic }: TrustCenterProps) {
  const docs = buildLegalDocuments()
  const page = docs[topic]
  const c = LEGAL_CONFIG

  return (
    <section className="trust-page">
      <div className="trust-inner">
        <a
          className="back-link"
          href={back.href}
          onClick={(event) => followInternalLink(event, back.onBack)}
        >
          <ArrowLeft size={15} aria-hidden="true" /> {back.label}
        </a>

        <div className="trust-heading">
          <span className="section-kicker">
            <Shield size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 5 }} aria-hidden="true" />
            {c.brandName.toUpperCase()} · {c.operatorName.toUpperCase()} · VERSION {c.documentVersion} ({c.effectiveDate})
          </span>
          <h1>{page.title}</h1>
          <p>{page.summary}</p>
        </div>

        <nav className="trust-topic-nav" aria-label="Documents juridiques Afrocomics">
          {TOPIC_ORDER.map((key) => {
            const active = key === topic
            return (
              <a
                key={key}
                href={trustPaths[key]}
                className={`chip-btn ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => followInternalLink(event, () => onSelectTopic(key))}
              >
                {docs[key].shortLabel}
              </a>
            )
          })}
        </nav>

        {topic === 'legal' && (
          <div className="trust-operator-card">
            <div className="trust-operator-head">
              <Building2 size={18} aria-hidden="true" />
              <strong>Fiche d’identification éditeur — {c.operatorName}</strong>
            </div>
            <dl className="trust-operator-grid">
              <div>
                <dt>Éditeur</dt>
                <dd>{c.operatorName} (plateforme {c.brandName})</dd>
              </div>
              <div>
                <dt>Juridiction</dt>
                <dd>{c.jurisdictionCountry}</dd>
              </div>
              <div>
                <dt>Statut juridique</dt>
                <dd>{c.legalForm}</dd>
              </div>
              <div>
                <dt>Direction de publication</dt>
                <dd>{c.publicationDirector}</dd>
              </div>
              <div>
                <dt>RCCM</dt>
                <dd>{c.rccm}</dd>
              </div>
              <div>
                <dt>IFU</dt>
                <dd>{c.ifu}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="trust-sections">
          {page.sections.map((sec) => (
            <section key={sec.heading}>
              <h2>{sec.heading}</h2>
              {sec.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}
              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="trust-list">
                  {sec.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  )
}
