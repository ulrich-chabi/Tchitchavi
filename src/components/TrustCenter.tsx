import { ArrowLeft } from 'lucide-react'

export type TrustTopic = 'terms' | 'refunds' | 'content' | 'copyright' | 'privacy' | 'creator'
type Language = 'fr' | 'en'

const pageCopy = {
  fr: {
    draft: 'DOCUMENTS DE TRAVAIL · À VALIDER AVANT TOUT LANCEMENT',
    back: 'Retour à l’accueil',
    intro: 'Ces informations décrivent le prototype Tchitchavi. Elles ne constituent pas des conditions juridiques définitives. Les pays servis, l’entité responsable et les coordonnées de contact restent à préciser.',
    pages: {
      terms: { title: 'Conditions d’utilisation', sections: [
        ['Le service', 'Tchitchavi présente des histoires illustrées créées par des artistes. Le prototype permet la découverte, la lecture d’aperçus, la création de comptes et, avec le backend de démonstration activé, un parcours d’achat simulé. Aucun paiement réel n’est encaissé.'],
        ['Comptes et accès', 'Chaque personne est responsable de la confidentialité de ses identifiants et des actions réalisées depuis son compte. Les fonctions disponibles peuvent évoluer pendant la phase de prototype.'],
        ['Œuvres et achats', 'Les créateurs conservent leurs droits sur leurs œuvres. Le mode simulé ajoute une œuvre à une bibliothèque de démonstration; il ne crée pas de transaction commerciale et ne garantit pas encore un service de conservation à vie.'],
        ['À compléter', 'L’identité de l’opérateur, les pays concernés, les règles de résiliation, les limites de responsabilité et les mécanismes de réclamation doivent être définis après validation juridique locale.'],
      ] },
      refunds: { title: 'Achats et remboursements', sections: [
        ['Prototype actuel', 'Le bouton d’achat ne débite aucun moyen de paiement. Il simule une confirmation uniquement si le backend a été explicitement activé pour les démonstrations.'],
        ['Avant des ventes réelles', 'La politique devra préciser les délais de réclamation, les cas d’accès technique impossible, les achats accidentels, les remboursements partiels et le traitement des litiges selon les lois des pays servis.'],
        ['État', 'Aucun paiement réel, remboursement ou contestation n’est traité par ce site à ce stade. Les coordonnées du service d’assistance et le processus de demande doivent être ajoutés avant la vente de contenu.'],
      ] },
      content: { title: 'Règles de contenu', sections: [
        ['Respect des personnes', 'Les œuvres et commentaires ne doivent pas contenir de menaces, de harcèlement ciblé, de divulgation de données privées, de fraude, de spam ou d’incitation à la violence.'],
        ['Contenus sensibles', 'Les créateurs doivent signaler clairement les thèmes sensibles et respecter les exigences d’âge des pays concernés. Les règles détaillées sur les contenus adultes, la violence et les restrictions d’âge restent à fixer avant lancement.'],
        ['Création humaine', 'La charte produit actuelle demande des œuvres créées par des personnes et n’accepte pas les œuvres générées par IA. Les outils d’assistance éventuels ne doivent pas transformer une œuvre générée en œuvre présentée comme humaine.'],
        ['Signalement', 'Un lecteur connecté peut signaler une œuvre ou un commentaire depuis la page concernée. L’administration peut examiner le dossier, masquer un commentaire ou archiver une œuvre. Le prototype ne définit pas encore de délais garantis.'],
      ] },
      copyright: { title: 'Droits d’auteur et réclamations', sections: [
        ['Droits sur les œuvres', 'Les créateurs doivent publier uniquement du contenu qu’ils ont créé ou qu’ils sont autorisés à diffuser. Les couvertures et pages de démonstration sont inventées pour ce prototype.'],
        ['Signaler une œuvre', 'Utilisez le signalement « Droits d’auteur » sur la fiche concernée et indiquez l’œuvre, les éléments contestés et les informations permettant d’examiner la demande. Évitez d’envoyer des données personnelles qui ne sont pas nécessaires.'],
        ['Procédure à établir', 'Une procédure complète devra prévoir un canal de contact vérifié, les pièces justificatives, l’examen et la notification aux parties, les demandes de rétablissement et les délais applicables dans chaque territoire. Aucun représentant légal ni adresse de réclamation n’est encore configuré.'],
      ] },
      privacy: { title: 'Données et confidentialité', sections: [
        ['Données du prototype', 'Selon les fonctions utilisées, Supabase peut traiter l’adresse courriel et le profil, les favoris, les achats de démonstration, la progression de lecture, les commentaires, les signalements et les informations de versement saisies par les créateurs.'],
        ['Utilisation', 'Ces données servent à fournir les fonctions du compte, protéger les œuvres, afficher la bibliothèque et administrer la démonstration. Les pages payantes sont stockées dans un espace privé; les aperçus passent par des liens signés de courte durée.'],
        ['Fournisseurs et conservation', 'L’hébergement du front et Supabase sont les composants prévus. La région, les sous-traitants, les transferts internationaux, les durées de conservation et les procédures d’accès ou de suppression doivent être confirmés avec l’opérateur avant un lancement.'],
        ['Informations de versement', 'Les coordonnées saisies dans une demande de retrait sont visibles par le créateur concerné et l’administration. Ne saisissez pas de numéro de carte ou de code secret. Le prototype ne déclenche aucun transfert.'],
      ] },
      creator: { title: 'Repères pour les créateurs', sections: [
        ['Vos œuvres', 'Vous restez titulaire de vos droits. Les autorisations d’hébergement, d’affichage, de promotion et de retrait devront être définies dans un contrat accepté avant toute exploitation commerciale.'],
        ['Revenus de démonstration', 'Le taux de commission initial de 25 % est une valeur de démonstration modifiable, pas un engagement commercial. Les achats actuels sont simulés et les soldes ne sont pas des fonds versés.'],
        ['Versements', 'Le prototype permet de demander un retrait sur un solde rendu disponible manuellement par l’administration. Un refus restitue le montant réservé. Le paiement reste une opération manuelle externe, à recetter et encadrer avant lancement.'],
        ['Ressources et assistance', 'Le guide de publication, le contrat créateur, les seuils commerciaux définitifs et le canal d’assistance restent à produire.'],
      ] },
    },
  },
  en: {
    draft: 'WORKING DOCUMENTS · REVIEW REQUIRED BEFORE LAUNCH', back: 'Back to home',
    intro: 'This information describes the Tchitchavi prototype. It is not final legal terms. The countries served, responsible entity and contact details still need to be set.',
    pages: {
      terms: { title: 'Terms of use', sections: [['The service', 'Tchitchavi presents illustrated stories created by artists. The prototype supports discovery, previews and accounts, plus a simulated purchase flow when the demo backend is enabled. No real payment is collected.'], ['Accounts and access', 'Each person is responsible for keeping their sign-in details private and for activity on their account. Features may change during the prototype phase.'], ['Stories and purchases', 'Creators retain rights to their work. Simulated purchases add a story to a demo library; they are not commercial transactions and do not yet promise lifetime service.'], ['To complete', 'The operator identity, countries served, cancellation rules, liability limits and complaint process need local legal review.']] },
      refunds: { title: 'Purchases and refunds', sections: [['Current prototype', 'The purchase button does not charge a payment method. It simulates confirmation only when the backend has been explicitly enabled for demos.'], ['Before real sales', 'The policy must define complaint windows, technical access failures, accidental purchases, partial refunds and disputes under the laws of the countries served.'], ['Status', 'This site does not currently process real payments, refunds or disputes. Support contact details and a request process must be added before content is sold.']] },
      content: { title: 'Content rules', sections: [['Respect for people', 'Stories and comments must not contain threats, targeted harassment, exposure of private data, fraud, spam or incitement to violence.'], ['Sensitive content', 'Creators should clearly label sensitive themes and follow age requirements in the relevant countries. Detailed rules for adult content, violence and age limits remain to be set before launch.'], ['Human-created work', 'The current product charter requires human-created work and does not accept AI-generated works. Any assistance tools must not disguise generated work as human-created.'], ['Reporting', 'Signed-in readers can report a story or comment from its page. Admins can review reports, hide comments or archive stories. The prototype does not promise response times.']] },
      copyright: { title: 'Copyright and complaints', sections: [['Rights to stories', 'Creators should publish only content they made or are authorized to distribute. Demo covers and pages are invented for this prototype.'], ['Report a story', 'Use the “Copyright” report on the relevant story and identify the work, the material in question and details needed to review the request. Avoid unnecessary personal data.'], ['Process to establish', 'A complete process needs a verified contact channel, supporting documents, review and notice to the parties, restoration requests and timelines for each territory. No legal representative or complaint address is configured yet.']] },
      privacy: { title: 'Data and privacy', sections: [['Prototype data', 'Depending on features used, Supabase may process email and profile details, favorites, demo purchases, reading progress, comments, reports and payout details entered by creators.'], ['Use', 'Data supports account features, content protection, libraries and demo administration. Paid pages are stored privately; previews use short-lived signed links.'], ['Providers and retention', 'Static hosting and Supabase are planned components. The region, subprocessors, international transfers, retention periods and access or deletion procedures must be confirmed with the operator before launch.'], ['Payout details', 'Details entered in a withdrawal request are visible to that creator and admins. Do not enter card numbers or security codes. The prototype does not send funds.']] },
      creator: { title: 'Creator information', sections: [['Your work', 'You retain your rights. Hosting, display, promotion and withdrawal permissions must be set out in a contract accepted before commercial use.'], ['Demo earnings', 'The initial 25% commission is a changeable demo value, not a commercial commitment. Purchases are simulated and balances are not paid funds.'], ['Payouts', 'The prototype supports a withdrawal request against a balance made available manually by an admin. Rejections return the reserved amount. Payment remains an external manual operation requiring review before launch.'], ['Resources and support', 'A publishing guide, creator contract, final commercial thresholds and support channel still need to be prepared.']] },
    },
  },
} satisfies Record<Language, { draft: string; back: string; intro: string; pages: Record<TrustTopic, { title: string; sections: [string, string][] }> }>

export function TrustCenter({ language, topic, onBack }: { language: Language; topic: TrustTopic; onBack: () => void }) {
  const copy = pageCopy[language]
  const page = copy.pages[topic]
  return <section className="trust-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15} /> {copy.back}</button>
    <div className="trust-heading"><span className="section-kicker">TCHITCHAVI · {copy.draft}</span><h1>{page.title}</h1><p>{copy.intro}</p></div>
    <div className="trust-sections">{page.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}</div>
  </section>
}
