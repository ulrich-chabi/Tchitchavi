import { BookOpen, Clock, Eye, FileText, Layers, Send, Tag } from 'lucide-react'
import type { Work } from '../data/demoWorks'
import {
  studioProjectToWork,
  studioStatusClass,
  studioStatusLabel,
  type StudioProject,
} from '../data/studioTypes'
import {
  followInternalLink,
  STUDIO_HOME_PATH,
  studioWorkChaptersPath,
  studioWorkPath,
  studioWorkPricingPath,
} from '../lib/routing'

export type StudioWorkSection = 'details' | 'chapters' | 'pricing'

type StudioWorkHeaderProps = {
  project: StudioProject
  activeSection: StudioWorkSection
  chapterTitle?: string
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onGoPricing: (workId: string) => void
  onPublishProject?: () => void
  onOpenWork: (work: Work) => void
  onOpenReader: (work: Work, startPage?: number) => void
}

function formatSavedTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts))
  } catch {
    return 'à l’instant'
  }
}

export function StudioWorkHeader({
  project,
  activeSection,
  chapterTitle,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onGoPricing,
  onPublishProject,
  onOpenWork,
  onOpenReader,
}: StudioWorkHeaderProps) {
  const workTitle = project.title.trim() || 'Nouvelle œuvre'
  const liveWork = project.status === 'published' ? studioProjectToWork(project) : null

  return (
    <section className="studio-work-header">
      <div className="tc-container">
        <nav aria-label="Fil d’Ariane" className="tc-breadcrumb">
          <ol>
            <li>
              <a href={STUDIO_HOME_PATH} onClick={(e) => followInternalLink(e, onGoDashboard)}>
                Mes œuvres
              </a>
            </li>
            <li>
              <a
                href={studioWorkPath(project.id)}
                aria-current={activeSection === 'details' && !chapterTitle ? 'page' : undefined}
                onClick={(e) => followInternalLink(e, () => onGoDetails(project.id))}
              >
                {workTitle}
              </a>
            </li>
            {activeSection === 'chapters' && !chapterTitle && (
              <li>
                <a
                  href={studioWorkChaptersPath(project.id)}
                  aria-current="page"
                  onClick={(e) => followInternalLink(e, () => onGoChapters(project.id))}
                >
                  Chapitres
                </a>
              </li>
            )}
            {activeSection === 'chapters' && chapterTitle && (
              <>
                <li>
                  <a
                    href={studioWorkChaptersPath(project.id)}
                    onClick={(e) => followInternalLink(e, () => onGoChapters(project.id))}
                  >
                    Chapitres
                  </a>
                </li>
                <li>
                  <a href={window.location.pathname} aria-current="page" onClick={(e) => e.preventDefault()}>
                    {chapterTitle}
                  </a>
                </li>
              </>
            )}
            {activeSection === 'pricing' && (
              <li>
                <a
                  href={studioWorkPricingPath(project.id)}
                  aria-current="page"
                  onClick={(e) => followInternalLink(e, () => onGoPricing(project.id))}
                >
                  Tarifs
                </a>
              </li>
            )}
          </ol>
        </nav>

        <div className="studio-work-header-row">
          <div className="studio-work-header-identity">
            <span className="studio-work-mini-cover" aria-hidden="true">
              <img src={project.coverImage} alt="" width={64} height={96} />
            </span>
            <div className="studio-work-header-copy">
              <div className="studio-topbar-badges">
                <span className={`studio-status-pill ${studioStatusClass(project.status)}`}>
                  {studioStatusLabel(project.status)}
                </span>
                <span className="studio-autosave">Enregistré · {formatSavedTime(project.updatedAt)}</span>
              </div>
              <h1>{workTitle}</h1>
            </div>
          </div>

          <div className="studio-topbar-actions">
            {liveWork ? (
              <>
                <button type="button" className="btn-secondary" onClick={() => onOpenWork(liveWork)}>
                  <Eye size={15} aria-hidden="true" />
                  Voir la fiche
                </button>
                <button type="button" className="btn-primary" onClick={() => onOpenReader(liveWork, 1)}>
                  <BookOpen size={15} aria-hidden="true" />
                  Lire
                </button>
              </>
            ) : project.status === 'pending_review' ? (
              <span className="btn-secondary" style={{ cursor: 'default' }}>
                <Clock size={15} aria-hidden="true" />
                En attente Web Label
              </span>
            ) : (
              onPublishProject && (
                <button type="button" className="btn-gold" onClick={onPublishProject}>
                  <Send size={15} aria-hidden="true" />
                  {project.firstApprovedAt
                    ? 'Publier l’œuvre'
                    : project.status === 'rejected'
                      ? 'Soumettre à nouveau'
                      : 'Soumettre à Web Label'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Dedicated sub-page navigation — each item opens its own focused page */}
        <nav aria-label="Sections de l’œuvre" className="studio-subnav">
          <a
            href={studioWorkPath(project.id)}
            className={`studio-subnav-link ${activeSection === 'details' ? 'is-active' : ''}`}
            aria-current={activeSection === 'details' ? 'page' : undefined}
            onClick={(e) => followInternalLink(e, () => onGoDetails(project.id))}
          >
            <FileText size={15} aria-hidden="true" />
            Fiche
          </a>
          <a
            href={studioWorkChaptersPath(project.id)}
            className={`studio-subnav-link ${activeSection === 'chapters' ? 'is-active' : ''}`}
            aria-current={activeSection === 'chapters' ? 'page' : undefined}
            onClick={(e) => followInternalLink(e, () => onGoChapters(project.id))}
          >
            <Layers size={15} aria-hidden="true" />
            Chapitres ({project.chapters.length})
          </a>
          <a
            href={studioWorkPricingPath(project.id)}
            className={`studio-subnav-link ${activeSection === 'pricing' ? 'is-active' : ''}`}
            aria-current={activeSection === 'pricing' ? 'page' : undefined}
            onClick={(e) => followInternalLink(e, () => onGoPricing(project.id))}
          >
            <Tag size={15} aria-hidden="true" />
            Tarifs
          </a>
        </nav>
      </div>
    </section>
  )
}
