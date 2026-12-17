import { ArrowLeft } from 'lucide-react'

export type TrustTopic = 'terms' | 'refunds' | 'content' | 'copyright' | 'privacy' | 'creator' | 'cookies'

const trustCopy = {
  draft: 'DOCUMENTS DE TRAVAIL · PROTOTYPE N1',
  back: 'Retour à l’accueil',
  intro:
    'Ces informations cadrent le prototype Afrocomics (édité par Web Label). Elles constituent des documents de travail qui seront finalisés et validés juridiquement avant toute commercialisation (Niveau 3).',
  pages: {
    terms: {
      title: 'Conditions d’utilisation',
      sections: [
        ['Le service', 'Afrocomics est une plateforme de lecture numérique éditée par Web Label, dédiée aux récits illustrés et créations vérifiées. En phase N1, le site fonctionne en mode prototype local sans débit réel.'],
        ['Accès et comptes', 'Les fonctionnalités de compte et de synchronisation serveur seront activées lors de la phase N2. En N1, vos préférences et lectures de test restent enregistrées sur votre appareil.'],
        ['Propriété des œuvres', 'Chaque créateur conserve intégralement ses droits d’auteur sur ses créations. Les illustrations présentes dans cette démonstration sont des créations de prototype.'],
      ],
    },
    refunds: {
      title: 'Achats et remboursements',
      sections: [
        ['Moyens de paiement prévus', 'La version commerciale prévoit le règlement international par carte bancaire (Visa / Mastercard), PayPal, Apple Pay et Google Pay.'],
        ['Mode prototype N1', 'Aucun paiement réel n’est encaissé dans cette version de démonstration. Le bouton d’achat simule uniquement le déblocage local d’une œuvre.'],
        ['Politique de remboursement', 'Les délais de réclamation et conditions de remboursement seront précisés et validés juridiquement avant la mise en ligne commerciale.'],
      ],
    },
    content: {
      title: 'Règles de contenu & transparence IA',
      sections: [
        ['Contrôle préalable Web Label', 'Avant toute publication publique sur Afrocomics, chaque œuvre est vérifiée par Web Label : qualité des planches, cohérence de l’offre et protection des lecteurs contre les contenus trompeurs ou frauduleux.'],
        ['Transparence sur l’assistance IA', 'Les créations assistées par des outils d’intelligence artificielle sont acceptées à condition d’être déclarées honnêtement lors de la soumission afin d’être signalées clairement aux lecteurs. Toute assistance IA dissimulée entraîne le refus ou le retrait de l’œuvre.'],
        ['Respect de la communauté', 'Les contenus publiés doivent respecter les personnes et les lois applicables : zéro harcèlement, arnaque, plagiat ou incitation à la violence.'],
      ],
    },
    copyright: {
      title: 'Droits d’auteur',
      sections: [
        ['Protection des auteurs', 'Les auteurs ne doivent publier que des œuvres dont ils détiennent les droits. Une procédure dédiée de signalement et de retrait sera opérationnelle avant le lancement public.'],
      ],
    },
    privacy: {
      title: 'Données et confidentialité',
      sections: [
        ['Prototype local N1', 'Dans ce prototype N1, aucune donnée personnelle n’est collectée ni envoyée vers un serveur externe : vos favoris, suivis et progressions de lecture restent uniquement dans le stockage local de votre navigateur.'],
        ['Avant lancement commercial', 'La politique définitive détaillera les finalités, durées de conservation, sous-traitants et droits des utilisateurs conformément au cadre juridique applicable (incluant la Loi n° 2017-20 et l’APDP au Bénin pour l’entité opératrice).'],
      ],
    },
    creator: {
      title: 'Guide créateurs',
      sections: [
        ['Vos droits', 'Vous restez propriétaire de vos œuvres. Les modalités d’hébergement, de rémunération et de retrait seront présentées dans un contrat créateur validé avant l’ouverture commerciale.'],
        ['Validation Web Label', 'Chaque soumission fait l’objet d’une revue préalable par Web Label (qualité éditoriale, authenticité de l’offre et exactitude de la mention Création originale / Assisté par IA).'],
      ],
    },
    cookies: {
      title: 'Cookies et stockage local',
      sections: [
        ['Stockage minimal', 'Aucun traceur publicitaire n’est chargé. Le navigateur conserve uniquement votre thème et vos données de prototype locales. Vous pouvez les effacer à tout moment depuis les réglages de votre navigateur.'],
      ],
    },
  } satisfies Record<TrustTopic, { title: string; sections: [string, string][] }>,
}

export function TrustCenter({ topic, onBack }: { topic: TrustTopic; onBack: () => void }) {
  const page = trustCopy.pages[topic]
  return (
    <section className="trust-page">
      <div className="trust-inner">
        <a className="back-link" href="/" onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onBack()
          }}
        >
          <ArrowLeft size={15} /> {trustCopy.back}
        </a>
        <div className="trust-heading">
          <span className="section-kicker">AFROCOMICS · WEB LABEL · {trustCopy.draft}</span>
          <h1>{page.title}</h1>
          <p>{trustCopy.intro}</p>
        </div>
        <div className="trust-sections">
          {page.sections.map(([heading, body]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
        </div>
      </div>
    </section>
  )
}
