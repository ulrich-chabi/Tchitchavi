import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Plus,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { StudioReadinessBar } from '../../components/StudioReadinessBar'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import type { Work } from '../../data/catalogTypes'
import { formatChapterPrice } from '../../data/i18n'
import {
  isChapterReadyToSell,
  studioProjectToWork,
  type StudioChapter,
  type StudioProject,
  type StudioWorkStatus,
} from '../../data/studioTypes'
import { chapterSalesPath, chapterShareUrl, followInternalLink, studioChapterEditorPath } from '../../lib/routing'

type StudioChaptersListPageProps = {
  project: StudioProject
  onUpdateProject: (
    projectId: string,
    patch: Partial<StudioProject>,
  ) => Promise<{ status?: StudioWorkStatus; error: string | null }>
  onAddChapter: (projectId: string) => Promise<StudioChapter>
  onUpdateChapter: (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => void
  onDeleteChapter: (projectId: string, chapterId: string) => Promise<{ error: string | null }> | { error: string | null }
  onMoveChapter: (projectId: string, chapterId: string, dir: -1 | 1) => void
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onOpenChapterEditor: (workId: string, chapterId: string) => void
  onOpenPublicWork: (work: Work) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onOpenReader: (work: Work, startPage?: number) => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
}

export function StudioChaptersListPage({
  project,
  onUpdateProject,
  onAddChapter,
  onUpdateChapter,
  onDeleteChapter,
  onMoveChapter,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onOpenChapterEditor,
  onOpenPublicWork,
  onOpenChapterSales,
  onOpenReader,
  onNotify,
}: StudioChaptersListPageProps) {
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [addingChapter, setAddingChapter] = useState(false)
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null)

  const previewWork = studioProjectToWork(project)

  const handleCopyLink = async (ch: StudioChapter, chapterNumber: number) => {
    const url = chapterShareUrl(previewWork, chapterNumber)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedChapterId(ch.id)
      onNotify?.(`Lien de vente du chapitre ${chapterNumber} copié.`, 'success')
      window.setTimeout(() => setCopiedChapterId((curr) => (curr === ch.id ? null : curr)), 2200)
    } catch {
      setFeedback({ kind: 'ok', text: `Lien de vente : ${url}` })
    }
  }

  const handleAddChapter = async () => {
    setAddingChapter(true)
    try {
      const created = await onAddChapter(project.id)
      onOpenChapterEditor(project.id, created.id)
    } catch (err) {
      setFeedback({ kind: 'warn', text: err instanceof Error ? err.message : 'Ajout impossible.' })
    } finally {
      setAddingChapter(false)
    }
  }

  const handlePublish = async () => {
    if (!project.title.trim() || !project.creator.trim()) {
      setFeedback({ kind: 'warn', text: 'Complétez le titre et le créateur dans la section Fiche série avant de publier.' })
      return
    }
    if (!project.chapters.some((ch) => ch.plates.length > 0)) {
      setFeedback({ kind: 'warn', text: 'Importez au moins une planche dans un chapitre avant de publier.' })
      return
    }
    const desired: StudioWorkStatus = project.firstApprovedAt ? 'published' : 'pending_review'
    const res = await onUpdateProject(project.id, { status: desired })
    if (res.error) {
      setFeedback({ kind: 'warn', text: res.error })
    } else if (res.status === 'pending_review' || desired === 'pending_review') {
      setFeedback({ kind: 'ok', text: 'Série transmise à Web Label pour sa 1re validation unique.' })
    } else {
      setFeedback({ kind: 'ok', text: 'Série publiée. Copiez le lien de vente de chaque chapitre publié pour vos campagnes.' })
    }
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <StudioWorkHeader
        project={project}
        activeSection="chapters"
        onGoDashboard={onGoDashboard}
        onGoDetails={onGoDetails}
        onGoChapters={onGoChapters}
        onPublishProject={() => void handlePublish()}
        onOpenWork={onOpenPublicWork}
        onOpenReader={onOpenReader}
      />

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <StudioReadinessBar
            project={project}
            activeSection="chapters"
            onGoDetails={onGoDetails}
            onGoChapters={onGoChapters}
            onPublishProject={() => void handlePublish()}
          />

          {feedback && (
            <div
              role="status"
              className={feedback.kind === 'warn' ? 'weblabel-review-box' : 'tc-dialog-notice'}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 18,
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
            <div className="studio-chapters-page-head">
              <div>
                <h2>Chapitres &amp; Ventes ({project.chapters.length})</h2>
                <p>
                  Chaque chapitre possède son propre prix (gratuit ou payant en F CFA, € ou $) et son propre lien de
                  vente partageable pour vos campagnes publicitaires.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                disabled={addingChapter}
                onClick={() => void handleAddChapter()}
              >
                <Plus size={16} aria-hidden="true" />
                {addingChapter ? 'Ajout…' : 'Nouveau chapitre'}
              </button>
            </div>

            <div className="studio-chapter-list-full">
              {project.chapters.map((ch, idx) => {
                const chapterNum = ch.chapterNumber ?? idx + 1
                const priceLabel = ch.isFree || ch.priceAmount <= 0
                  ? 'Gratuit'
                  : formatChapterPrice(ch.priceAmount, ch.priceCurrency)
                const isCopied = copiedChapterId === ch.id
                const canShare = isChapterReadyToSell(project, ch)

                return (
                  <article key={ch.id} className="studio-chapter-full-row">
                    <div className="studio-chapter-full-main">
                      <span className="chapter-num">CH.{String(chapterNum).padStart(2, '0')}</span>
                      <div className="studio-chapter-full-info">
                        <a
                          href={studioChapterEditorPath(project.id, ch.id)}
                          className="studio-chapter-full-title"
                          onClick={(e) => followInternalLink(e, () => onOpenChapterEditor(project.id, ch.id))}
                        >
                          {ch.title.trim() || `Chapitre ${chapterNum}`}
                        </a>
                        <div className="studio-chapter-full-meta">
                          <span className="studio-pricing-mini">{priceLabel}</span>
                          <span>
                            {ch.plates.length} planche{ch.plates.length > 1 ? 's' : ''}
                          </span>
                          {!ch.isFree && ch.priceAmount > 0 && (
                            <span>
                              {ch.freePreviewPages > 0
                                ? `Aperçu ${ch.freePreviewPages} planches`
                                : 'Page de vente seule'}
                            </span>
                          )}
                          <span className={`studio-status-pill ${ch.status === 'published' ? 'is-published' : 'is-draft'}`}>
                            {ch.status === 'published' ? 'Publié' : 'Brouillon'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="studio-chapter-full-actions">
                      <div className="studio-chapter-order-group">
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label="Monter ce chapitre"
                          disabled={idx === 0}
                          onClick={() => onMoveChapter(project.id, ch.id, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label="Descendre ce chapitre"
                          disabled={idx === project.chapters.length - 1}
                          onClick={() => onMoveChapter(project.id, ch.id, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label={ch.status === 'published' ? 'Passer en brouillon' : 'Marquer publié'}
                          title={
                            ch.status === 'published'
                              ? 'Passer en brouillon'
                              : ch.plates.length === 0
                                ? 'Ajoutez au moins une planche avant de publier ce chapitre'
                                : 'Marquer publié'
                          }
                          onClick={() => {
                            if (ch.status !== 'published' && ch.plates.length === 0) {
                              setFeedback({
                                kind: 'warn',
                                text: 'Impossible de publier un chapitre vide. Importez au moins une planche dans son éditeur.',
                              })
                              return
                            }
                            onUpdateChapter(project.id, ch.id, {
                              status: ch.status === 'published' ? 'draft' : 'published',
                            })
                          }}
                        >
                          {ch.status === 'published' ? <Unlock size={14} /> : <Lock size={14} />}
                        </button>
                        {project.chapters.length > 1 &&
                          (confirmDeleteId === ch.id ? (
                            <span className="studio-confirm-inline" role="group" aria-label="Confirmer la suppression">
                              <button
                                type="button"
                                className="btn-primary studio-confirm-mini"
                                onClick={() => {
                                  void Promise.resolve(onDeleteChapter(project.id, ch.id)).then((res) => {
                                    if (res?.error) setFeedback({ kind: 'warn', text: res.error })
                                    setConfirmDeleteId(null)
                                  })
                                }}
                              >
                                Supprimer
                              </button>
                              <button
                                type="button"
                                className="btn-ghost studio-confirm-mini"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Annuler
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="studio-icon-mini studio-icon-mini--danger"
                              aria-label="Supprimer ce chapitre"
                              onClick={() => setConfirmDeleteId(ch.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          ))}
                      </div>

                      {canShare && (
                        <>
                          <button
                            type="button"
                            className="btn-ghost studio-card-btn"
                            onClick={() => void handleCopyLink(ch, chapterNum)}
                          >
                            {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                            {isCopied ? 'Lien copié' : 'Copier le lien'}
                          </button>

                          <a
                            href={chapterSalesPath(previewWork, chapterNum)}
                            className="btn-ghost studio-card-btn"
                            onClick={(e) => followInternalLink(e, () => onOpenChapterSales(previewWork, chapterNum))}
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                            Page vente
                          </a>
                        </>
                      )}

                      <a
                        href={studioChapterEditorPath(project.id, ch.id)}
                        className="btn-secondary studio-card-btn"
                        onClick={(e) => followInternalLink(e, () => onOpenChapterEditor(project.id, ch.id))}
                      >
                        Éditer &amp; prix
                        <ArrowRight size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
