import { ArrowLeft, CheckCircle2, FileUp, Plus, ShieldCheck, Tag } from 'lucide-react'
import { followInternalLink, STUDIO_HOME_PATH, STUDIO_RULES_PATH } from '../../lib/routing'

type StudioRulesPageProps = {
  onBackDashboard: () => void
  onCreateProjectAndOpen: () => void
}

export function StudioRulesPage({ onBackDashboard, onCreateProjectAndOpen }: StudioRulesPageProps) {
  return (
    <div style={{ paddingBottom: 80 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <nav aria-label="Fil d’Ariane" className="tc-breadcrumb">
            <ol>
              <li>
                <a href={STUDIO_HOME_PATH} onClick={(e) => followInternalLink(e, onBackDashboard)}>
                  Mes œuvres
                </a>
              </li>
              <li>
                <a href={STUDIO_RULES_PATH} aria-current="page" onClick={(e) => e.preventDefault()}>
                  Règles créateurs
                </a>
              </li>
            </ol>
          </nav>

          <span className="section-kicker">POLITIQUE &amp; FONCTIONNEMENT · WEB LABEL</span>
          <h1>Règles créateurs Afrocomics</h1>
          <p>
            Tout ce qu’il faut savoir sur vos droits, l’import de planches, la tarification libre et la première
            validation Web Label.
          </p>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="studio-rules-grid">
            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h2>1. Propriété intégrale de vos œuvres</h2>
              <p>
                Vous conservez 100 % de vos droits d’auteur sur vos scénarios, personnages, planches et fichiers
                sources. Afrocomics assure uniquement la diffusion et le confort de lecture sur la plateforme.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <FileUp size={20} aria-hidden="true" />
              </span>
              <h2>2. Import Images &amp; PDF sans casse</h2>
              <p>
                Ajoutez vos planches en JPG, PNG ou WebP, ou importez directement un PDF (jusqu’à 30 Mo / 40 pages par
                chapitre). Chaque page PDF est convertie au format uniforme du lecteur avec découpe automatique des
                doubles pages paysage et repérage des pages blanches.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <Tag size={20} aria-hidden="true" />
              </span>
              <h2>3. Prix libre &amp; ajustements après lancement</h2>
              <p>
                Aucun plafond de prix n’est imposé : choisissez librement entre Gratuit, Achat définitif ou Abonnement
                lecteur (avec votre rythme de chapitres). Vous pouvez augmenter ou diminuer vos prix à tout moment
                après le lancement (inflation, promotions) avec préavis 30 jours ou maintien de l’ancien tarif pour vos
                abonnés existants.
              </p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <h2>4. Validation unique Web Label à la 1re mise en ligne</h2>
              <p>
                Lorsqu’une toute nouvelle œuvre est publiée pour la première fois, l’équipe Web Label vérifie sa
                qualité technique, l’authenticité de l’offre et l’absence d’arnaque. Une fois l’œuvre validée, vos
                chapitres suivants et vos révisions tarifaires paraissent directement.
              </p>
            </article>
          </div>

          <div className="studio-rules-actions">
            <a
              href={STUDIO_HOME_PATH}
              className="btn-secondary"
              onClick={(e) => followInternalLink(e, onBackDashboard)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Retour à mes œuvres
            </a>
            <button type="button" className="btn-primary" onClick={onCreateProjectAndOpen}>
              <Plus size={16} aria-hidden="true" />
              Créer une œuvre
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
