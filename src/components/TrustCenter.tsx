import { ArrowLeft } from 'lucide-react'
import { followInternalLink, type BackTarget } from '../lib/routing'

export type TrustTopic = 'terms' | 'refunds' | 'content' | 'copyright' | 'privacy' | 'creator' | 'cookies'

const trustCopy = {
  draft: 'DOCUMENTS DE TRAVAIL · PRODUIT TEST N2',
  back: 'Retour à l’accueil',
  intro:
    'Ces informations cadrent la version Produit Test N2 d’Afrocomics (éditée par Web Label). Elles constituent des documents de travail qui seront finalisés et validés juridiquement avant toute ouverture commerciale (Niveau 3).',
  pages: {
    terms: {
      title: 'Conditions d’utilisation',
      sections: [
        ['Le service', 'Afrocomics est une plateforme de lecture numérique éditée par Web Label, dédiée aux récits illustrés et créations vérifiées. En phase N2 (Produit Test), la plateforme fonctionne en temps réel sur Supabase avec paiements sandbox sans débit bancaire réel.'],
        ['Accès et comptes', 'Vous pouvez créer un compte test pour synchroniser votre bibliothèque, retrouver vos chapitres achetés et publier vos séries dans l’Espace Créateur (soumis à la 1re validation Web Label).'],
        ['Propriété des œuvres', 'Chaque créateur conserve intégralement ses droits d’auteur sur ses créations. Les illustrations présentes dans cette démonstration sont des créations de prototype.'],
      ],
    },
    refunds: {
      title: 'Achats et remboursements',
      sections: [
        ['Moyens de paiement prévus', 'La version commerciale prévoit le règlement international par carte bancaire (Visa / Mastercard), PayPal, Apple Pay et Google Pay.'],
        ['Mode Produit Test N2 (Sandbox)', 'Aucun paiement réel n’est encaissé dans cette version de test. Les achats chapitre par chapitre passent par un bac à sable serveur sécurisé pour valider le parcours complet avant l’intégration Stripe / PayPal de Niveau 3.'],
        ['Politique de remboursement', 'Les délais de réclamation et conditions de remboursement seront précisés et validés juridiquement avant la mise en ligne commerciale.'],
      ],
    },
    content: {
      title: 'Règles de contenu & qualité',
      sections: [
        ['Validation unique Web Label à la 1re publication', 'Lorsqu’une nouvelle œuvre est publiée pour la première fois sur Afrocomics, Web Label contrôle la qualité des planches, la conformité technique (images / PDF) et la légitimité anti-arnaque. Une fois l’œuvre approuvée, les chapitres suivants et les ajustements de tarifs sont publiés directement.'],
        ['Liberté tarifaire chapitre par chapitre', 'Chaque créateur fixe librement le prix de chacun de ses chapitres (gratuit d’appel ou payant en F CFA, € ou $, sans plafond) et dispose d’un lien de vente direct par chapitre pour ses réseaux et publicités. Les prix restent ajustables après lancement (inflation, promotions).'],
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
        ['Données en phase Produit Test N2', 'Les comptes test, bibliothèques, achats sandbox par chapitre et brouillons créateurs sont hébergés en Europe (Supabase Paris) avec contrôle d’accès serveur (RLS) et planches privées délivrées par liens signés temporaires. Toutes les données synthétiques de test sont isolées et purgées avant la mise en production commerciale (N3).'],
        ['Avant lancement commercial', 'La politique définitive détaillera les finalités, durées de conservation, sous-traitants et droits des utilisateurs conformément au cadre juridique applicable (incluant la Loi n° 2017-20 et l’APDP au Bénin pour l’entité opératrice).'],
      ],
    },
    creator: {
      title: 'Guide créateurs',
      sections: [
        ['Vos droits', 'Vous restez propriétaire de vos œuvres. Les modalités d’hébergement, de rémunération et de retrait seront présentées dans un contrat créateur validé avant l’ouverture commerciale.'],
        ['Formats d’import & 1re validation Web Label', 'Importez vos planches (JPG, PNG, WebP) ou vos PDF (convertis automatiquement page par page avec option de découpe des doubles pages). Seule la première mise en ligne d’une nouvelle œuvre passe par la validation Web Label (qualité et lutte anti-arnaque).'],
        ['Prix libre par chapitre & lien de vente direct', 'Aucun plafond de prix et zéro système de pièces : vous fixez librement le prix de chaque chapitre (F CFA, € ou $), activez ou non l’aperçu gratuit des 2 premières planches, partagez votre lien de vente sur vos pubs, puis poursuivez votre série chapitre après chapitre.'],
      ],
    },
    cookies: {
      title: 'Cookies et stockage local',
      sections: [
        ['Stockage minimal', 'Aucun traceur publicitaire n’est chargé. Le navigateur conserve uniquement votre thème, votre session d’authentification Supabase et vos préférences locales d’affichage.'],
      ],
    },
  } satisfies Record<TrustTopic, { title: string; sections: [string, string][] }>,
}

export function TrustCenter({ topic, back }: { topic: TrustTopic; back: BackTarget }) {
  const page = trustCopy.pages[topic]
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
