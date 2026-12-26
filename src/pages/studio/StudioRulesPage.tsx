import { ArrowLeft, CheckCircle2, FileUp, Link2, Plus, ShieldCheck } from 'lucide-react'
import { followInternalLink, STUDIO_RULES_PATH, type BackTarget } from '../../lib/routing'

type StudioRulesPageProps = {
  back: BackTarget
  onCreateProjectAndOpen: () => void
}

export function StudioRulesPage({ back, onCreateProjectAndOpen }: StudioRulesPageProps) {
  return (
    <div style={{ paddingBottom: 80 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <nav aria-label="Fil d’Ariane" className="tc-breadcrumb">
            <ol>
              <li>
                <a href={back.href} onClick={(e) => followInternalLink(e, back.onBack)}>
                  {back.originName}
                </a>
              </li>
              <li>
                <a href={STUDIO_RULES_PATH} aria-current="page" onClick={(e) => e.preventDefault()}>
                  Guide créateurs
                </a>
              </li>
            </ol>
          </nav>

          <span className="section-kicker">VENTE CHAPITRE PAR CHAPITRE · WEB LABEL</span>
          <h1>Comment publier et vendre sur Afrocomics</h1>
          <p>
            Lancez votre Chapitre 1 comme un vrai produit, fixez votre propre prix en F CFA, € ou $, partagez votre
            lien de vente sur vos réseaux/pubs, puis fidélisez vos lecteurs avec la suite de votre série.
          </p>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="studio-rules-grid">
            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <Link2 size={20} aria-hidden="true" />
              </span>
              <h2>1. Prix libre &amp; lien de vente par chapitre</h2>
              <p>
                Zéro système de pièces compliqué : chaque chapitre a son propre prix (gratuit d’appel ou payant en F
                CFA, € ou $, sans plafond) et génère immédiatement une page de vente dédiée partageable sur TikTok,
                Facebook Ads, Instagram ou WhatsApp.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <FileUp size={20} aria-hidden="true" />
              </span>
              <h2>2. Import Images &amp; PDF sans casse</h2>
              <p>
                Importez vos planches en JPG, PNG ou WebP, ou chargez directement un PDF (jusqu’à 30 Mo / 40 pages par
                chapitre). Les doubles pages paysage sont découpées automatiquement pour une lecture fluide sur mobile,
                avec option d’aperçu gratuit des 2 premières planches.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h2>3. Continuité de série &amp; liberté totale</h2>
              <p>
                Commencez par publier votre Chapitre 1, testez votre marché, puis ajoutez les Chapitres 2, 3, etc. à
                votre rythme. Vos lecteurs enchaînent naturellement d’un épisode au suivant et vous pouvez réviser vos
                prix à tout moment (inflation, promo) tout en gardant 100 % de vos droits d’auteur.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <h2>4. Validation unique Web Label à la 1re mise en ligne</h2>
              <p>
                Lorsqu’une nouvelle série est publiée pour la première fois, Web Label vérifie la qualité technique des
                planches et l’authenticité de l’offre. Une fois validée, tous vos prochains chapitres et ajustements de
                tarifs paraissent directement.
              </p>
            </article>
          </div>

          <div className="studio-rules-actions">
            <a
              href={back.href}
              className="btn-secondary"
              onClick={(e) => followInternalLink(e, back.onBack)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {back.label}
            </a>
            <button type="button" className="btn-primary" onClick={onCreateProjectAndOpen}>
              <Plus size={16} aria-hidden="true" />
              Créer ma première série
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
