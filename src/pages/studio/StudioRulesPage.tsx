import { ArrowLeft, CheckCircle2, ChevronRight, FileUp, Link2, Plus, ShieldCheck } from 'lucide-react'
import { CREATOR_PRICING_GRID, CREATOR_RULES_COPY, CREATOR_RULES_FAQ } from '../../data/marketingContent'
import { trackEvent } from '../../lib/analytics'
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

          <span className="section-kicker">{CREATOR_RULES_COPY.kicker}</span>
          <h1>{CREATOR_RULES_COPY.title}</h1>
          <p>{CREATOR_RULES_COPY.subtitle}</p>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="pricing-transparency-strip" style={{ marginBottom: 28 }} aria-label="Grille de commissions et délais de versement">
            {CREATOR_PRICING_GRID.cards.map((card) => (
              <article key={card.label} className="pricing-transparency-card">
                <strong className="pricing-transparency-value">{card.value}</strong>
                <span className="pricing-transparency-label">{card.label}</span>
                <p>{card.detail}</p>
              </article>
            ))}
          </div>

          <div className="studio-rules-grid">
            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <Link2 size={20} aria-hidden="true" />
              </span>
              <h2>{CREATOR_RULES_COPY.cards[0].title}</h2>
              <p>{CREATOR_RULES_COPY.cards[0].body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <FileUp size={20} aria-hidden="true" />
              </span>
              <h2>{CREATOR_RULES_COPY.cards[1].title}</h2>
              <p>{CREATOR_RULES_COPY.cards[1].body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h2>{CREATOR_RULES_COPY.cards[2].title}</h2>
              <p>{CREATOR_RULES_COPY.cards[2].body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <h2>{CREATOR_RULES_COPY.cards[3].title}</h2>
              <p>{CREATOR_RULES_COPY.cards[3].body}</p>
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
              {CREATOR_RULES_COPY.primaryCta}
            </button>
          </div>
          <p className="hero-reassurance" style={{ marginTop: 14 }}>
            {CREATOR_RULES_COPY.reassurance}
          </p>
        </div>
      </section>

      <section className="tc-section tc-section--alt tc-section--deferred" aria-labelledby="creator-faq-heading">
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 22 }}>
            <div>
              <span className="section-kicker">QUESTIONS FRÉQUENTES</span>
              <h2 id="creator-faq-heading">{CREATOR_RULES_COPY.faqTitle}</h2>
            </div>
          </div>

          <div className="faq-accordion">
            {CREATOR_RULES_FAQ.map((item) => (
              <details
                key={item.id}
                className="faq-item"
                onToggle={(e) => {
                  if (e.currentTarget.open) {
                    trackEvent('faq_toggle', { faq_id: item.id, page: 'studio_rules' })
                  }
                }}
              >
                <summary className="faq-summary">
                  <ChevronRight size={17} className="faq-chevron" aria-hidden="true" />
                  <span>{item.question}</span>
                </summary>
                <div className="faq-answer">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
