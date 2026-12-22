import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  ImagePlus,
  Scissors,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type DragEvent } from 'react'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import type { Work } from '../../data/demoWorks'
import { validateCreatorPricing, type StudioChapter, type StudioPlate, type StudioProject, type StudioWorkStatus } from '../../data/studioTypes'
import { isImageFile, isPdfFile, readImageAsDataUrl, sortFilesNaturally } from '../../lib/imageResize'
import { followInternalLink, slugify, studioChapterEditorPath, studioWorkChaptersPath } from '../../lib/routing'
import { exportPlatesToPdf } from '../../lib/studioPdf'
import { extractPdfToPlates } from '../../lib/studioPdfImport'

type StudioChapterEditorPageProps = {
  project: StudioProject
  chapter: StudioChapter
  storageWarning: string | null
  onUpdateProject: (
    projectId: string,
    patch: Partial<StudioProject>,
  ) => Promise<{ status?: StudioWorkStatus; error: string | null }>
  onUpdateChapter: (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => void
  onAddPlates: (projectId: string, chapterId: string, plates: StudioPlate[]) => Promise<void> | void
  onMovePlate: (projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => void
  onDeletePlate: (projectId: string, chapterId: string, plateId: string) => void
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onGoPricing: (workId: string) => void
  onOpenChapterEditor: (workId: string, chapterId: string) => void
  onOpenPublicWork: (work: Work) => void
  onOpenReader: (work: Work, startPage?: number) => void
}

export function StudioChapterEditorPage({
  project,
  chapter,
  storageWarning,
  onUpdateProject,
  onUpdateChapter,
  onAddPlates,
  onMovePlate,
  onDeletePlate,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onGoPricing,
  onOpenChapterEditor,
  onOpenPublicWork,
  onOpenReader,
}: StudioChapterEditorPageProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [splitDoubleSpreads, setSplitDoubleSpreads] = useState(true)
  const [importProgress, setImportProgress] = useState<string | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const previewTitleId = useId()

  useEffect(() => {
    const dialog = previewDialogRef.current
    if (!dialog) return
    if (previewOpen) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [previewOpen])

  const chapterIdx = project.chapters.findIndex((c) => c.id === chapter.id)
  const prevChapter = chapterIdx > 0 ? project.chapters[chapterIdx - 1] : null
  const nextChapter = chapterIdx >= 0 && chapterIdx < project.chapters.length - 1 ? project.chapters[chapterIdx + 1] : null

  const processChapterFiles = async (fileList: FileList | File[]) => {
    const files = sortFilesNaturally(Array.from(fileList))
    if (files.length === 0) return

    const pdfFiles = files.filter(isPdfFile)
    const imageFiles = files.filter((f) => !isPdfFile(f) && isImageFile(f))

    if (pdfFiles.length === 0 && imageFiles.length === 0) {
      setFeedback({ kind: 'warn', text: 'Formats acceptés : images JPG, PNG, WebP ou fichier PDF.' })
      return
    }

    const remainingSlots = Math.max(0, 40 - chapter.plates.length)
    if (remainingSlots <= 0) {
      setFeedback({
        kind: 'warn',
        text: 'Ce chapitre a atteint la limite de 40 planches. Créez un nouveau chapitre pour la suite.',
      })
      return
    }

    const addedPlates: StudioPlate[] = []
    let splitSpreadsCount = 0
    let blankHintsCount = 0
    let truncatedByLimit = false

    try {
      for (const pdfFile of pdfFiles) {
        const slotsLeft = remainingSlots - addedPlates.length
        if (slotsLeft <= 0) {
          truncatedByLimit = true
          break
        }
        setImportProgress(`Lecture du PDF « ${pdfFile.name} »…`)
        const result = await extractPdfToPlates(pdfFile, {
          splitDoubleSpreads,
          remainingSlots: slotsLeft,
          onProgress: (current, total) => setImportProgress(`Extraction PDF : page ${current} / ${total}…`),
        })
        splitSpreadsCount += result.splitSpreads
        blankHintsCount += result.blankHints
        if (result.truncatedByLimit) truncatedByLimit = true
        for (const extracted of result.plates) {
          addedPlates.push({
            id: extracted.id,
            src: extracted.src,
            name: extracted.name,
            origin: 'pdf',
            fromDoubleSpread: extracted.fromDoubleSpread,
            maybeBlank: extracted.maybeBlank,
          })
        }
      }

      if (imageFiles.length > 0) {
        const cap = Math.max(0, remainingSlots - addedPlates.length)
        if (imageFiles.length > cap) truncatedByLimit = true
        const batch = imageFiles.slice(0, cap)
        for (let i = 0; i < batch.length; i += 1) {
          const file = batch[i]
          setImportProgress(`Optimisation image ${i + 1} / ${batch.length}…`)
          const dataUrl = await readImageAsDataUrl(file, 720, 0.8)
          addedPlates.push({
            id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            src: dataUrl,
            name: file.name,
            origin: 'upload',
          })
        }
      }

      if (addedPlates.length > 0) {
        setImportProgress('Enregistrement sécurisé dans le stockage privé…')
        await onAddPlates(project.id, chapter.id, addedPlates)
        const parts: string[] = [
          `${addedPlates.length} planche${addedPlates.length > 1 ? 's' : ''} prête${addedPlates.length > 1 ? 's' : ''}`,
        ]
        if (splitSpreadsCount > 0) {
          parts.push(
            `${splitSpreadsCount} double${splitSpreadsCount > 1 ? 's' : ''} page${splitSpreadsCount > 1 ? 's' : ''} découpée${splitSpreadsCount > 1 ? 's' : ''} pour mobile`,
          )
        }
        if (blankHintsCount > 0) {
          parts.push(
            `${blankHintsCount} page${blankHintsCount > 1 ? 's' : ''} quasi blanche${blankHintsCount > 1 ? 's' : ''} repérée${blankHintsCount > 1 ? 's' : ''}`,
          )
        }
        if (truncatedByLimit) {
          parts.push('limite de 40 planches atteinte pour ce chapitre')
        }
        setFeedback({ kind: 'ok', text: `${parts.join(' · ')}.` })
      }
    } catch (err) {
      setFeedback({
        kind: 'warn',
        text: err instanceof Error ? err.message : 'Un fichier n’a pas pu être importé. Vérifiez le PDF ou les images.',
      })
    } finally {
      setImportProgress(null)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer.files?.length) {
      void processChapterFiles(event.dataTransfer.files)
    }
  }

  const handleAddSamplePlates = async () => {
    const now = Date.now()
    const samples: StudioPlate[] = [
      { id: `pl-${now}-1`, src: '/artworks/page-niani-01.jpg', name: 'planche-01.jpg', origin: 'preset' },
      { id: `pl-${now}-2`, src: project.coverImage || '/artworks/cover-niani.jpg', name: 'planche-02.jpg', origin: 'preset' },
      { id: `pl-${now}-3`, src: '/artworks/cover-kora.jpg', name: 'planche-03.jpg', origin: 'preset' },
    ]
    try {
      await onAddPlates(project.id, chapter.id, samples)
      setFeedback({ kind: 'ok', text: '3 planches d’essai ajoutées au chapitre.' })
    } catch (err) {
      setFeedback({ kind: 'warn', text: err instanceof Error ? err.message : 'Erreur d’ajout.' })
    }
  }

  const handleExportPdf = async () => {
    if (chapter.plates.length === 0) return
    setExportingPdf(true)
    try {
      const filename = `${slugify(`${project.title}-${chapter.title}`)}.pdf`
      await exportPlatesToPdf(
        filename,
        chapter.plates.map((p) => p.src),
      )
      setFeedback({ kind: 'ok', text: `PDF « ${filename} » téléchargé (${chapter.plates.length} pages).` })
    } catch {
      setFeedback({ kind: 'warn', text: 'Impossible de générer le PDF pour ces planches.' })
    } finally {
      setExportingPdf(false)
    }
  }

  const handlePublishWork = async () => {
    if (!project.title.trim() || !project.creator.trim()) {
      setFeedback({ kind: 'warn', text: 'Renseignez d’abord le titre et le créateur dans la section Fiche.' })
      return
    }
    if (!validateCreatorPricing(project.pricingModel, project.price).valid) {
      setFeedback({ kind: 'warn', text: 'Vérifiez le tarif dans la section Tarifs avant de publier.' })
      return
    }
    if (!project.chapters.some((c) => c.plates.length > 0)) {
      setFeedback({ kind: 'warn', text: 'Ajoutez au moins une planche avant de publier.' })
      return
    }
    const desired: StudioWorkStatus = project.firstApprovedAt ? 'published' : 'pending_review'
    const res = await onUpdateProject(project.id, { status: desired })
    if (res.error) setFeedback({ kind: 'warn', text: res.error })
    else if (res.status === 'pending_review' || desired === 'pending_review') {
      setFeedback({ kind: 'ok', text: 'Œuvre transmise à Web Label pour sa 1re validation unique !' })
    } else {
      setFeedback({ kind: 'ok', text: 'Œuvre publiée !' })
    }
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <StudioWorkHeader
        project={project}
        activeSection="chapters"
        chapterTitle={chapter.title.trim() || `Chapitre ${chapterIdx + 1}`}
        onGoDashboard={onGoDashboard}
        onGoDetails={onGoDetails}
        onGoChapters={onGoChapters}
        onGoPricing={onGoPricing}
        onPublishProject={() => void handlePublishWork()}
        onOpenWork={onOpenPublicWork}
        onOpenReader={onOpenReader}
      />

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="studio-chapter-nav-strip">
            <a
              href={studioWorkChaptersPath(project.id)}
              className="back-link"
              style={{ marginBottom: 0 }}
              onClick={(e) => followInternalLink(e, () => onGoChapters(project.id))}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Tous les chapitres
            </a>

            <div className="studio-chapter-siblings">
              {prevChapter && (
                <a
                  href={studioChapterEditorPath(project.id, prevChapter.id)}
                  className="btn-ghost studio-card-btn"
                  onClick={(e) => followInternalLink(e, () => onOpenChapterEditor(project.id, prevChapter.id))}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Chapitre précédent
                </a>
              )}
              {nextChapter && (
                <a
                  href={studioChapterEditorPath(project.id, nextChapter.id)}
                  className="btn-ghost studio-card-btn"
                  onClick={(e) => followInternalLink(e, () => onOpenChapterEditor(project.id, nextChapter.id))}
                >
                  Chapitre suivant
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {storageWarning && (
            <div className="weblabel-review-box" role="alert" style={{ marginBottom: 16 }}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{storageWarning}</span>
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

          <div className="studio-page-card studio-chapter-editor">
            <div className="studio-chapter-editor-head">
              <div className="tc-field" style={{ flex: '1 1 260px' }}>
                <label htmlFor="ch-title-input">Titre du chapitre</label>
                <input
                  id="ch-title-input"
                  maxLength={80}
                  value={chapter.title}
                  onChange={(e) => onUpdateChapter(project.id, chapter.id, { title: e.target.value })}
                />
              </div>

              <div className="studio-chapter-toggles">
                <button
                  type="button"
                  className={`chip-btn ${chapter.isFree ? 'is-active' : ''}`}
                  aria-pressed={chapter.isFree}
                  onClick={() => onUpdateChapter(project.id, chapter.id, { isFree: !chapter.isFree })}
                >
                  {chapter.isFree ? 'Aperçu gratuit' : 'Accès payant'}
                </button>
                <button
                  type="button"
                  className={`chip-btn ${chapter.status === 'published' ? 'is-active' : ''}`}
                  aria-pressed={chapter.status === 'published'}
                  onClick={() =>
                    onUpdateChapter(project.id, chapter.id, {
                      status: chapter.status === 'published' ? 'draft' : 'published',
                    })
                  }
                >
                  {chapter.status === 'published' ? 'Statut : Publié' : 'Statut : Brouillon'}
                </button>
              </div>
            </div>

            {/* DRAG & DROP IMAGES + REAL PDF EXTRACTION */}
            <div
              className={`studio-dropzone ${isDragging ? 'is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <FileUp size={24} aria-hidden="true" />
              <div>
                <strong>Importer vos images ou votre fichier PDF</strong>
                <p>
                  Les images (JPG, PNG, WebP) sont triées dans l’ordre naturel et les PDF (jusqu’à 30 Mo / 40 pages)
                  sont convertis page par page au format uniforme du lecteur.
                </p>
              </div>

              <label className="studio-pdf-option">
                <input
                  type="checkbox"
                  checked={splitDoubleSpreads}
                  onChange={(e) => setSplitDoubleSpreads(e.target.checked)}
                />
                <Scissors size={14} aria-hidden="true" />
                <span>Découper automatiquement les doubles pages PDF (paysage → 2 planches lisibles sur mobile)</span>
              </label>

              <div className="studio-dropzone-actions">
                <label className="btn-primary studio-file-label">
                  <ImagePlus size={16} aria-hidden="true" />
                  <span>{importProgress ?? 'Ajouter des images'}</span>
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.png,.webp,.avif"
                    multiple
                    className="visually-hidden"
                    disabled={Boolean(importProgress)}
                    onChange={(e) => {
                      const picked = e.target.files ? Array.from(e.target.files) : []
                      e.target.value = ''
                      if (picked.length > 0) void processChapterFiles(picked)
                    }}
                  />
                </label>
                <label className="btn-secondary studio-file-label">
                  <FileUp size={16} aria-hidden="true" />
                  <span>Importer un PDF</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    className="visually-hidden"
                    disabled={Boolean(importProgress)}
                    onChange={(e) => {
                      const picked = e.target.files ? Array.from(e.target.files) : []
                      e.target.value = ''
                      if (picked.length > 0) void processChapterFiles(picked)
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={Boolean(importProgress)}
                  onClick={() => void handleAddSamplePlates()}
                >
                  + Planches d’essai
                </button>
              </div>
            </div>

            {/* PLATES TOOLBAR & FULL-WIDTH GRID */}
            <div className="studio-plates-bar">
              <span>
                <strong>{chapter.plates.length}</strong> planche{chapter.plates.length > 1 ? 's' : ''} dans ce chapitre
                (max 40)
              </span>
              <div className="studio-plates-bar-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={chapter.plates.length === 0}
                  onClick={() => setPreviewOpen(true)}
                >
                  <Eye size={15} aria-hidden="true" />
                  Aperçu Lecteur
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={chapter.plates.length === 0 || exportingPdf}
                  onClick={() => void handleExportPdf()}
                >
                  <Download size={15} aria-hidden="true" />
                  {exportingPdf ? 'Export…' : 'Exporter en PDF'}
                </button>
              </div>
            </div>

            {chapter.plates.length === 0 ? (
              <div className="studio-plates-empty">
                <p>Aucune planche dans ce chapitre. Glissez vos images ou un PDF ci-dessus pour commencer.</p>
              </div>
            ) : (
              <div className="studio-plates-grid studio-plates-grid--wide">
                {chapter.plates.map((plate, idx) => (
                  <div key={plate.id} className="studio-plate-card">
                    <div className="studio-plate-thumb">
                      <img src={plate.src} alt={`Planche ${idx + 1}`} width={320} height={480} loading="lazy" />
                      <span className="studio-plate-num">P.{String(idx + 1).padStart(2, '0')}</span>
                      {plate.maybeBlank ? (
                        <span className="studio-plate-origin studio-plate-origin--warn">Blanche ?</span>
                      ) : plate.origin === 'pdf' ? (
                        <span className="studio-plate-origin">{plate.fromDoubleSpread ? 'PDF ½' : 'PDF'}</span>
                      ) : null}
                    </div>
                    <div className="studio-plate-actions">
                      <button
                        type="button"
                        className="studio-icon-mini"
                        aria-label="Déplacer la planche vers la gauche"
                        disabled={idx === 0}
                        onClick={() => onMovePlate(project.id, chapter.id, plate.id, -1)}
                      >
                        <ArrowLeft size={13} />
                      </button>
                      <button
                        type="button"
                        className="studio-icon-mini"
                        aria-label="Déplacer la planche vers la droite"
                        disabled={idx === chapter.plates.length - 1}
                        onClick={() => onMovePlate(project.id, chapter.id, plate.id, 1)}
                      >
                        <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        className="studio-icon-mini studio-icon-mini--danger"
                        aria-label="Retirer la planche"
                        onClick={() => onDeletePlate(project.id, chapter.id, plate.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="tc-field">
              <label htmlFor="ch-note-input">Note d’auteur (brouillon interne)</label>
              <textarea
                id="ch-note-input"
                rows={2}
                placeholder="Notes de mise en scène, rappels de dialogues ou repères internes…"
                value={chapter.authorNote}
                onChange={(e) => onUpdateChapter(project.id, chapter.id, { authorNote: e.target.value })}
              />
            </div>
          </div>
        </div>
      </section>

      {/* READER PREVIEW DIALOG */}
      <dialog
        ref={previewDialogRef}
        className="tc-dialog studio-preview-dialog"
        aria-labelledby={previewTitleId}
        onClose={() => setPreviewOpen(false)}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="tc-dialog-inner">
          <div className="tc-dialog-header">
            <div>
              <span className="section-kicker">APERÇU LECTEUR CONTINU</span>
              <h1 id={previewTitleId}>{chapter.title}</h1>
            </div>
            <form method="dialog">
              <button type="submit" className="tc-dialog-close" aria-label="Fermer l’aperçu">
                <X size={18} />
              </button>
            </form>
          </div>

          <div className="studio-preview-strip">
            {chapter.plates.map((plate, idx) => (
              <img
                key={plate.id}
                src={plate.src}
                alt={`Aperçu planche ${idx + 1}`}
                width={720}
                height={1080}
              />
            ))}
          </div>
        </div>
      </dialog>
    </div>
  )
}
