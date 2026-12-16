import { ArrowLeft } from 'lucide-react'

export type TrustTopic = 'terms' | 'refunds' | 'content' | 'copyright' | 'privacy' | 'creator' | 'cookies'
type Language = 'fr' | 'en'

const pageCopy = {
  fr: {
    draft: 'DOCUMENTS DE TRAVAIL · PROTOTYPE N1',
    back: 'Retour à l’accueil',
    intro:
      'Ces informations cadrent le prototype Tchitchavi. Elles constituent des documents de travail qui seront finalisés et validés juridiquement avant toute commercialisation (Niveau 3).',
    pages: {
      terms: {
        title: 'Conditions d’utilisation',
        sections: [
          ['Le service', 'Tchitchavi est une plateforme de lecture numérique dédiée aux scans, manhuas, comics et one-shots originaux. En phase N1, le site fonctionne en mode prototype local sans débit réel.'],
          ['Accès et comptes', 'Les fonctionnalités de compte et de synchronisation serveur seront activées lors de la phase N2. En N1, vos préférences et lectures de test restent enregistrées sur votre appareil.'],
          ['Propriété des œuvres', 'Chaque créateur conserve intégralement ses droits d’auteur sur ses créations. Les illustrations présentes dans cette démonstration sont des créations de prototype.'],
        ],
      },
      refunds: {
        title: 'Achats et remboursements',
        sections: [
          ['Moyens de paiement prévus', 'La version commerciale prévoit le règlement international par carte bancaire (Visa / Mastercard), PayPal, Apple Pay et Google Pay.'],
          ['Mode prototype N1', 'Aucun paiement réel n’est encaissé dans cette version de démonstration. Le bouton d’achat simule uniquement le déblocage local d’une série.'],
          ['Politique de remboursement', 'Les délais de réclamation et conditions de remboursement seront précisés et validés juridiquement avant la mise en ligne commerciale.'],
        ],
      },
      content: {
        title: 'Règles de contenu',
        sections: [
          ['Respect de la communauté', 'Les contenus publiés doivent respecter les personnes et les lois applicables : zéro harcèlement, fraude ou incitation à la violence.'],
          ['Création originale', 'La plateforme valorise les créations originales dessinées par leurs auteurs et interdit toute usurpation ou violation de droits d’auteur.'],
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
        ],
      },
      cookies: {
        title: 'Cookies et stockage local',
        sections: [
          ['Stockage minimal', 'Aucun traceur publicitaire n’est chargé. Le navigateur conserve uniquement votre thème, votre langue et vos données de prototype locales. Vous pouvez les effacer à tout moment depuis les réglages de votre navigateur.'],
        ],
      },
    },
  },
  en: {
    draft: 'WORKING DOCUMENTS · N1 PROTOTYPE',
    back: 'Back to home',
    intro:
      'These notices outline the Tchitchavi prototype. They are working drafts to be finalized and legally reviewed prior to commercial launch (Level 3).',
    pages: {
      terms: {
        title: 'Terms of use',
        sections: [
          ['The service', 'Tchitchavi is a digital reading platform for original scans, manhuas, comics and one-shots. In N1 mode, the site runs as a local prototype with no real charges.'],
          ['Accounts & access', 'Server accounts and cloud sync will activate in N2. During N1, your preferences and reading state remain stored locally on your device.'],
          ['Ownership', 'Creators retain full ownership of their works. Sample artwork shown here belongs strictly to this prototype.'],
        ],
      },
      refunds: {
        title: 'Purchases and refunds',
        sections: [
          ['Planned payment methods', 'Commercial checkout is designed around universal international payment methods: credit/debit cards (Visa / Mastercard), PayPal, Apple Pay and Google Pay.'],
          ['N1 prototype mode', 'No real charge is made in this prototype. The purchase modal only simulates unlocking a series locally.'],
          ['Refund policy', 'Final claim windows and refund terms will be finalized with legal review before commercial launch.'],
        ],
      },
      content: {
        title: 'Content rules',
        sections: [
          ['Community standards', 'Published stories must respect people and applicable law: zero harassment, fraud or incitement to violence.'],
          ['Original creation', 'The platform champions original creator-drawn works and prohibits copyright infringement.'],
        ],
      },
      copyright: {
        title: 'Copyright',
        sections: [
          ['Creator rights', 'Creators may only publish works they own or are authorized to distribute. A formal notice-and-takedown workflow will be active prior to commercial launch.'],
        ],
      },
      privacy: {
        title: 'Data and privacy',
        sections: [
          ['Local N1 prototype', 'In this N1 prototype, no personal data is sent to external servers: favourites, follows and reading progress stay solely in your browser’s local storage.'],
          ['Prior to launch', 'The final privacy policy will detail purposes, retention periods, subprocessors and user rights under applicable data protection frameworks (including Benin’s Law No. 2017-20 and APDP for the operating entity).'],
        ],
      },
      creator: {
        title: 'Creator guide',
        sections: [
          ['Your rights', 'You retain ownership of your series. Final revenue-share, hosting and payout terms will be set out in a reviewed creator agreement before commercial launch.'],
        ],
      },
      cookies: {
        title: 'Cookies and local storage',
        sections: [
          ['Minimal storage', 'No advertising trackers are loaded. The browser only saves your theme, language and local N1 prototype library state, which you can clear anytime in browser settings.'],
        ],
      },
    },
  },
} satisfies Record<
  Language,
  { draft: string; back: string; intro: string; pages: Record<TrustTopic, { title: string; sections: [string, string][] }> }
>

export function TrustCenter({ language, topic, onBack }: { language: Language; topic: TrustTopic; onBack: () => void }) {
  const copy = pageCopy[language]
  const page = copy.pages[topic]
  return (
    <section className="trust-page">
      <div className="trust-inner">
        <a className="back-link" href="/" onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onBack()
          }}
        >
          <ArrowLeft size={15} /> {copy.back}
        </a>
        <div className="trust-heading">
          <span className="section-kicker">TCHITCHAVI · {copy.draft}</span>
          <h1>{page.title}</h1>
          <p>{copy.intro}</p>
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
