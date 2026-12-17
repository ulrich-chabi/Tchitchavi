import { BookOpen, CheckCircle2, FileText, FileUp, Layers, ShieldCheck, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { CreatorStudio, type StudioTab } from '../components/CreatorStudio'
import type { Work } from '../data/demoWorks'
import { uiCopy } from '../data/i18n'
import type { StudioChapter, StudioPlate, StudioProject } from '../data/studioTypes'

type PublishPageProps = {
  projects: StudioProject[]
  storageWarning: string | null
  onCreateProject: () => StudioProject
  onUpdateProject: (projectId: string, patch: Partial<StudioProject>) => void
  onDeleteProject: (projectId: string) => void
  onAddChapter: (projectId: string) => StudioChapter
  onUpdateChapter: (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => void
  onDeleteChapter: (projectId: string, chapterId: string) => void
  onMoveChapter: (projectId: string, chapterId: string, dir: -1 | 1) => void
  onAddPlates: (projectId: string, chapterId: string, plates: StudioPlate[]) => void
  onMovePlate: (projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => void
  onDeletePlate: (projectId: string, chapterId: string, plateId: string) => void
  onOpenWork: (work: Work) => void
  onOpenReader: (work: Work, startPage?: number) => void
}

export function PublishPage({
  projects,
  storageWarning,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onAddChapter,
  onUpdateChapter,
  onDeleteChapter,
  onMoveChapter,
  onAddPlates,
  onMovePlate,
  onDeletePlate,
  onOpenWork,
  onOpenReader,
}: PublishPageProps) {
  const t = uiCopy
  const [requestedTab, setRequestedTab] = useState<StudioTab>('chapters')

  const scrollToStudio = (tab: StudioTab) => {
    setRequestedTab(tab)
    window.requestAnimationFrame(() => {
      document.getElementById('creator-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* LUXURY EDITORIAL CREATOR HERO */}
      <section className="creator-maison-hero">
        <div className="tc-container">
          <div className="creator-maison-hero-inner">
            <span className="section-kicker">{t.publishPageKicker}</span>
            <h1>{t.publishPageTitle}</h1>
            <p className="creator-maison-sub">{t.publishPageSub}</p>

            <div className="creator-maison-ctas">
              <button type="button" className="btn-primary" onClick={() => scrollToStudio('chapters')}>
                <Layers size={17} aria-hidden="true" />
                Ouvrir mon Studio &amp; Brouillons
              </button>
              <button type="button" className="btn-gold" onClick={() => scrollToStudio('details')}>
                <FileText size={17} aria-hidden="true" />
                Configurer mes tarifs &amp; abonnements
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4 PRESTIGE CREATOR PILLARS */}
      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="creator-bento-grid">
            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk1Title}</h3>
              <p>{t.publishPerk1Body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <FileUp size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk2Title}</h3>
              <p>{t.publishPerk2Body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <BookOpen size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk3Title}</h3>
              <p>{t.publishPerk3Body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk4Title}</h3>
              <p>{t.publishPerk4Body}</p>
            </article>
          </div>
        </div>
      </section>

      {/* INTERACTIVE CREATOR STUDIO (DRAFTS, CHAPTERS, IMAGES & REAL PDF CONVERSION, SUBSCRIPTIONS) */}
      <section className="tc-section" style={{ paddingTop: 16 }}>
        <div className="tc-container">
          <div className="section-header" style={{ marginBottom: 22 }}>
            <div>
              <span className="section-kicker">
                <Sparkles size={12} style={{ display: 'inline', marginRight: 5, verticalAlign: '-1px' }} />
                STUDIO ÉDITORIAL · PROTOTYPE N1
              </span>
              <h2>Vos brouillons, chapitres et planches au même endroit</h2>
              <p>
                Importez vos images ou vos PDF (convertis automatiquement pour la lecture mobile et PC), gardez vos
                chapitres en brouillon, fixez un achat définitif ou un abonnement lecteur juste et publiez à votre
                rythme.
              </p>
            </div>
          </div>

          <CreatorStudio
            projects={projects}
            activeTab={requestedTab}
            onChangeTab={setRequestedTab}
            storageWarning={storageWarning}
            onCreateProject={onCreateProject}
            onUpdateProject={onUpdateProject}
            onDeleteProject={onDeleteProject}
            onAddChapter={onAddChapter}
            onUpdateChapter={onUpdateChapter}
            onDeleteChapter={onDeleteChapter}
            onMoveChapter={onMoveChapter}
            onAddPlates={onAddPlates}
            onMovePlate={onMovePlate}
            onDeletePlate={onDeletePlate}
            onOpenWork={onOpenWork}
            onOpenReader={onOpenReader}
          />
        </div>
      </section>
    </div>
  )
}
