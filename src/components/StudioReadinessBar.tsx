import { ArrowRight, Check, Clock, Send } from 'lucide-react'
import type { StudioProject } from '../data/studioTypes'

type StudioReadinessBarProps = {
  project: StudioProject
  activeSection: 'details' | 'chapters'
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onPublishProject: () => void
}

export function StudioReadinessBar({
  project,
  activeSection,
  onGoDetails,
  onGoChapters,
  onPublishProject,
}: StudioReadinessBarProps) {
  if (project.status === 'published') return null

  const hasIdentity = Boolean(
    project.title.trim() &&
      project.title.trim().toLowerCase() !== 'nouvelle série' &&
      project.creator.trim(),
  )
  const totalPlates = project.chapters.reduce((sum, ch) => sum + ch.plates.length, 0)
  const hasReadyChapter = project.chapters.some((ch) => ch.plates.length > 0 && ch.status === 'published')
  const hasPlates = totalPlates > 0
  const isPending = project.status === 'pending_review'
  const isApproved = Boolean(project.firstApprovedAt)

  const canSubmit = hasIdentity && hasPlates && !isPending

  return (
    <section className="studio-readiness" aria-label="Progression avant mise en vente">
      <div className="studio-readiness-steps">
        <button
          type="button"
          className={`studio-readiness-step ${hasIdentity ? 'is-done' : activeSection === 'details' ? 'is-current' : ''}`}
          onClick={() => onGoDetails(project.id)}
        >
          <span className="studio-readiness-num" aria-hidden="true">
            {hasIdentity ? <Check size={13} /> : '1'}
          </span>
          <span className="studio-readiness-copy">
            <strong>Fiche série</strong>
            <span>{hasIdentity ? 'Titre & auteur prêts' : 'Personnaliser titre & synopsis'}</span>
          </span>
        </button>

        <button
          type="button"
          className={`studio-readiness-step ${hasReadyChapter ? 'is-done' : hasPlates ? 'is-current' : activeSection === 'chapters' ? 'is-current' : ''}`}
          onClick={() => onGoChapters(project.id)}
        >
          <span className="studio-readiness-num" aria-hidden="true">
            {hasReadyChapter ? <Check size={13} /> : '2'}
          </span>
          <span className="studio-readiness-copy">
            <strong>Chapitre &amp; planches</strong>
            <span>
              {hasReadyChapter
                ? `${totalPlates} planche${totalPlates > 1 ? 's' : ''} prête${totalPlates > 1 ? 's' : ''}`
                : hasPlates
                  ? `${totalPlates} planche${totalPlates > 1 ? 's' : ''} (passer 1 ch. en Publié)`
                  : 'Importer images ou PDF + tarif'}
            </span>
          </span>
        </button>

        <div
          className={`studio-readiness-step ${isApproved ? 'is-done' : isPending ? 'is-pending' : ''}`}
        >
          <span className="studio-readiness-num" aria-hidden="true">
            {isApproved ? <Check size={13} /> : isPending ? <Clock size={13} /> : '3'}
          </span>
          <span className="studio-readiness-copy">
            <strong>1re validation Web Label</strong>
            <span>
              {isPending
                ? 'En cours d’examen éditorial'
                : project.status === 'rejected'
                  ? 'Corrections demandées'
                  : isApproved
                    ? 'Approuvée — prête à republier'
                    : 'Contrôle qualité unique'}
            </span>
          </span>
        </div>
      </div>

      {canSubmit ? (
        <button type="button" className="btn-gold studio-readiness-cta" onClick={onPublishProject}>
          <Send size={14} aria-hidden="true" />
          {isApproved
            ? 'Republier la série'
            : project.status === 'rejected'
              ? 'Soumettre à nouveau'
              : 'Soumettre à Web Label'}
        </button>
      ) : !hasIdentity && activeSection !== 'details' ? (
        <button
          type="button"
          className="btn-secondary studio-readiness-cta"
          onClick={() => onGoDetails(project.id)}
        >
          Compléter la fiche
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      ) : hasIdentity && !hasPlates && activeSection !== 'chapters' ? (
        <button
          type="button"
          className="btn-secondary studio-readiness-cta"
          onClick={() => onGoChapters(project.id)}
        >
          Ajouter des planches
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      ) : null}
    </section>
  )
}
