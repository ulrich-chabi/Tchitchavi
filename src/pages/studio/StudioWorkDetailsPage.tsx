import { ArrowRight, CheckCircle2, ImagePlus, ShieldCheck, Trash2, X } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import { COVER_PRESETS, type Work } from '../../data/demoWorks'
import { GENRES } from '../../data/i18n'
import { formatPricingSummary, validateCreatorPricing, type StudioProject, type StudioWorkStatus } from '../../data/studioTypes'
import { isImageFile, readImageAsDataUrl } from '../../lib/imageResize'
import { followInternalLink, studioWorkChaptersPath, studioWorkPricingPath } from '../../lib/routing'

type StudioWorkDetailsPageProps = {
  project: StudioProject
  canDelete: boolean
  storageWarning: string | null
  onUpdateProject: (
    projectId: string,
    patch: Partial<StudioProject>,
  ) => Promise<{ status?: StudioWorkStatus; error: string | null }>
  onDeleteProject: (projectId: string) => Promise<{ error: string | null }> | { error: string | null }
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onGoPricing: (workId: string) => void
  onOpenPublicWork: (work: Work) => void
  onOpenReader: (work: Work, startPage?: number) => void
}

export function StudioWorkDetailsPage({
  project,
  canDelete,
  storageWarning,
  onUpdateProject,
  onDeleteProject,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onGoPricing,
  onOpenPublicWork,
  onOpenReader,
}: StudioWorkDetailsPageProps) {
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!isImageFile(file)) {
      setFeedback({ kind: 'warn', text: 'Sélectionnez une image JPG, PNG ou WebP pour la couverture.' })
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, 640, 0.84)
      const res = await onUpdateProject(project.id, { coverImage: dataUrl })
      if (res.error) setFeedback({ kind: 'warn', text: res.error })
      else setFeedback({ kind: 'ok', text: `Couverture « ${file.name} » enregistrée dans votre espace créateur.` })
    } catch {
      setFeedback({ kind: 'warn', text: 'Impossible de lire cette image. Essayez un fichier JPG, PNG ou WebP.' })
    }
  }

  const handlePublish = async () => {
    if (!project.title.trim() || !project.creator.trim()) {
      setFeedback({ kind: 'warn', text: 'Renseignez un titre et un nom de créateur avant de publier.' })
      return
    }
    const priceCheck = validateCreatorPricing(project.pricingModel, project.price)
    if (!priceCheck.valid) {
      setFeedback({ kind: 'warn', text: priceCheck.reason ?? 'Vérifiez votre tarif dans la section Tarifs.' })
      return
    }
    const hasPlates = project.chapters.some((ch) => ch.plates.length > 0)
    if (!hasPlates) {
      setFeedback({
        kind: 'warn',
        text: 'Ajoutez au moins une planche (images ou PDF) dans un chapitre avant de publier.',
      })
      return
    }

    const desiredStatus: StudioWorkStatus = project.firstApprovedAt ? 'published' : 'pending_review'
    const res = await onUpdateProject(project.id, { status: desiredStatus })
    if (res.error) {
      setFeedback({ kind: 'warn', text: res.error })
      return
    }
    if (res.status === 'pending_review' || desiredStatus === 'pending_review') {
      setFeedback({
        kind: 'ok',
        text: 'Œuvre transmise à Web Label pour sa 1re validation unique ! Une fois approuvée, vos prochains chapitres et ajustements de prix paraîtront directement.',
      })
    } else {
      setFeedback({
        kind: 'ok',
        text: 'Œuvre publiée en ligne ! Vous pouvez modifier ses tarifs ou ajouter des chapitres à tout moment.',
      })
    }
  }

  const publishedChaptersCount = project.chapters.filter((c) => c.status === 'published').length

  return (
    <div style={{ paddingBottom: 80 }}>
      <StudioWorkHeader
        project={project}
        activeSection="details"
        onGoDashboard={onGoDashboard}
        onGoDetails={onGoDetails}
        onGoChapters={onGoChapters}
        onGoPricing={onGoPricing}
        onPublishProject={() => void handlePublish()}
        onOpenWork={onOpenPublicWork}
        onOpenReader={onOpenReader}
      />

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          {storageWarning && (
            <div className="weblabel-review-box" role="alert" style={{ marginBottom: 18 }}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{storageWarning}</span>
            </div>
          )}

          {project.status === 'rejected' && project.reviewNote && (
            <div className="weblabel-review-box" role="alert" style={{ marginBottom: 18 }}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>
                <strong>Retour Web Label :</strong> {project.reviewNote}
              </span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className={feedback.kind === 'warn' ? 'weblabel-review-box' : 'tc-dialog-notice'}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 20,
              }}
            >
              <span style={{ flex: '1 1 0', minWidth: 0 }}>
                <CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
                {feedback.text}
              </span>
              <button
                type="button"
                className="btn-ghost"
                style={{ flexShrink: 0, minHeight: 30, padding: '0 8px' }}
                aria-label="Fermer le message"
                onClick={() => setFeedback(null)}
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="studio-page-card">
            <div className="studio-page-head">
              <h2>Identité de l’œuvre</h2>
              <p>Complétez les informations présentées aux lecteurs sur la fiche catalogue.</p>
            </div>

            <div className="studio-details-grid">
              <div className="tc-form">
                <div className="tc-form-row">
                  <div className="tc-field">
                    <label htmlFor="studio-title">Titre de l’œuvre</label>
                    <input
                      id="studio-title"
                      name="title"
                      maxLength={70}
                      placeholder="Ex. L’Éclipse d’obsidienne"
                      value={project.title}
                      onChange={(e) => onUpdateProject(project.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="tc-field">
                    <label htmlFor="studio-creator">Nom d’auteur ou studio</label>
                    <input
                      id="studio-creator"
                      name="creator"
                      maxLength={50}
                      placeholder="Ex. Studio Kora"
                      value={project.creator}
                      onChange={(e) => onUpdateProject(project.id, { creator: e.target.value })}
                    />
                  </div>
                </div>

                <div className="tc-field">
                  <label htmlFor="studio-genre">Genre</label>
                  <select
                    id="studio-genre"
                    name="genre"
                    value={project.genre}
                    onChange={(e) => onUpdateProject(project.id, { genre: e.target.value })}
                  >
                    {GENRES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tc-field">
                  <label htmlFor="studio-summary">Synopsis</label>
                  <textarea
                    id="studio-summary"
                    name="summary"
                    rows={4}
                    maxLength={280}
                    placeholder="Présentez votre univers et l’enjeu de l’histoire en deux ou trois phrases."
                    value={project.summary}
                    onChange={(e) => onUpdateProject(project.id, { summary: e.target.value })}
                  />
                </div>

                <div className="studio-details-footer">
                  <div className="studio-footer-links">
                    <a
                      href={studioWorkChaptersPath(project.id)}
                      className="btn-primary"
                      onClick={(e) => followInternalLink(e, () => onGoChapters(project.id))}
                    >
                      Gérer les chapitres
                      <ArrowRight size={15} aria-hidden="true" />
                    </a>
                    <a
                      href={studioWorkPricingPath(project.id)}
                      className="btn-secondary"
                      onClick={(e) => followInternalLink(e, () => onGoPricing(project.id))}
                    >
                      Configurer les tarifs
                    </a>
                  </div>

                  <div className="studio-footer-secondary">
                    {project.status === 'published' && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => {
                          onUpdateProject(project.id, { status: 'draft' })
                          setFeedback({
                            kind: 'ok',
                            text: 'Œuvre repassée en brouillon privé (retirée du catalogue public).',
                          })
                        }}
                      >
                        Repasser en brouillon
                      </button>
                    )}

                    {canDelete &&
                      (confirmDelete ? (
                        <div className="studio-confirm-inline" role="group" aria-label="Confirmer la suppression">
                          <span>Supprimer ?</span>
                          <button
                            type="button"
                            className="btn-primary studio-card-btn"
                            onClick={() => {
                              void Promise.resolve(onDeleteProject(project.id)).then((res) => {
                                if (res?.error) {
                                  setFeedback({ kind: 'warn', text: res.error })
                                  setConfirmDelete(false)
                                } else {
                                  onGoDashboard()
                                }
                              })
                            }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            className="btn-ghost studio-card-btn"
                            onClick={() => setConfirmDelete(false)}
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost studio-danger-btn"
                          onClick={() => setConfirmDelete(true)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Supprimer l’œuvre
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div className="studio-cover-column">
                <span className="section-kicker">APERÇU CATALOGUE</span>
                <div className="studio-live-card">
                  <div className="studio-live-card-media">
                    <img src={project.coverImage} alt={project.title || 'Couverture'} width={480} height={720} />
                    <span className="genre-pill genre-pill--default studio-live-badge">{project.genre}</span>
                  </div>
                  <div className="studio-live-card-body">
                    <strong>{project.title.trim() || 'Titre de votre œuvre'}</strong>
                    <span>{project.creator.trim() || 'Votre nom d’auteur'}</span>
                    <div className="studio-live-card-meta">
                      <span>
                        {publishedChaptersCount || project.chapters.length}{' '}
                        {(publishedChaptersCount || project.chapters.length) === 1 ? 'chapitre' : 'chapitres'}
                      </span>
                      <strong className="work-card-price">
                        {formatPricingSummary(project.pricingModel, project.price, project.subscriptionCadence).split(' · ')[0]}
                      </strong>
                    </div>
                  </div>
                </div>

                <label className="studio-cover-upload-btn">
                  <ImagePlus size={16} aria-hidden="true" />
                  <span>Importer une couverture</span>
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.png,.webp,.avif"
                    className="visually-hidden"
                    onChange={(e) => void handleCoverUpload(e)}
                  />
                </label>

                <div className="tc-field">
                  <label htmlFor="studio-cover-preset">Ou choisir une couverture d’essai</label>
                  <select
                    id="studio-cover-preset"
                    value={COVER_PRESETS.find((c) => c.src === project.coverImage)?.id ?? ''}
                    onChange={(e) => {
                      const found = COVER_PRESETS.find((c) => c.id === e.target.value)
                      if (found) onUpdateProject(project.id, { coverImage: found.src, accentHex: found.accent })
                    }}
                  >
                    <option value="" disabled>
                      Couverture personnalisée
                    </option>
                    {COVER_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.labelFr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
