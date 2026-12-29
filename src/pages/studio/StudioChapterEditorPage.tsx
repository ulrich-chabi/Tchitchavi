import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  History,
  ImagePlus,
  Link2,
  Scissors,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import type { Work } from '../../data/demoWorks'
import { formatChapterPrice, fromMinorUnit, toMinorUnit, type Currency } from '../../data/i18n'
import {
  getChapterNotReadyReason,
  isChapterReadyToSell,
  studioProjectToWork,
  validateChapterPricing,
  type StudioChapter,
  type StudioPlate,
  type StudioProject,
  type StudioWorkStatus,
} from '../../data/studioTypes'
import { isImageFile, isPdfFile, readImageAsDataUrl, sortFilesNaturally } from '../../lib/imageResize'
import {
  chapterSalesPath,
  chapterShareUrl,
  followInternalLink,
  slugify,
  studioChapterEditorPath,
  studioWorkChaptersPath,
} from '../../lib/routing'
import { exportPlatesToPdf } from '../../lib/studioPdf'
import { extractPdfToPlates } from '../../lib/studioPdfImport'

const REVISION_REASONS = [
  'Ajustement inflation / coûts de création',
  'Offre promotionnelle temporaire',
  'Évolution de la série',
  'Passage en gratuit d’appel',
] as const

type StudioChapterEditorPageProps = {
  project: StudioProject
  chapter: StudioChapter
  storageWarning: string | null
  onUpdateProject: (
    projectId: string,
    patch: Partial<StudioProject>,
  ) => Promise<{ status?: StudioWorkStatus; error: string | null }>
  onUpdateChapter: (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => void
  onReviseChapterPricing: (
    projectId: string,
    chapterId: string,
    input: {
      isFree: boolean
      priceAmount: number
      priceCurrency: Currency
      freePreviewPages: number
      reason: string
    },
  ) => Promise<{ error: string | null }>
  onAddPlates: (projectId: string, chapterId: string, plates: StudioPlate[]) => Promise<void> | void
  onMovePlate: (projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => void
  onDeletePlate: (projectId: string, chapterId: string, plateId: string) => void
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onOpenChapterEditor: (workId: string, chapterId: string) => void
  onOpenPublicWork: (work: Work) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onOpenReader: (work: Work, startPage?: number) => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
}

function formatRevisionDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts))
  } catch {
    return 'à l’instant'
  }
}

export function StudioChapterEditorPage({
  project,
  chapter,
  storageWarning,
  onUpdateProject,
  onUpdateChapter,
  onReviseChapterPricing,
  onAddPlates,
  onMovePlate,
  onDeletePlate,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onOpenChapterEditor,
  onOpenPublicWork,
  onOpenChapterSales,
  onOpenReader,
  onNotify,
}: StudioChapterEditorPageProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [splitDoubleSpreads, setSplitDoubleSpreads] = useState(true)
  const [importProgress, setImportProgress] = useState<string | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  // Local pricing editor state (initialized per chapter via key on component)
  const [isFreeMode, setIsFreeMode] = useState<boolean>(chapter.isFree || chapter.priceAmount <= 0)
  const [currency, setCurrency] = useState<Currency>(chapter.priceCurrency ?? 'XOF')
  const [amountInput, setAmountInput] = useState<string>(() => {
    const val = fromMinorUnit(chapter.priceAmount, chapter.priceCurrency ?? 'XOF')
    return val > 0 ? String(val) : (chapter.priceCurrency ?? 'XOF') === 'XOF' ? '1700' : '2.99'
  })
  const [offerPreview, setOfferPreview] = useState<boolean>((chapter.freePreviewPages ?? 0) > 0)
  const [revisionReason, setRevisionReason] = useState<string>(REVISION_REASONS[0])
  const [savingPrice, setSavingPrice] = useState(false)

  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const previewTitleId = useId()

  useEffect(() => {
    if (!importProgress) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [importProgress])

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
  const chapterNumber = chapter.chapterNumber ?? (chapterIdx >= 0 ? chapterIdx + 1 : 1)
  const prevChapter = chapterIdx > 0 ? project.chapters[chapterIdx - 1] : null
  const nextChapter = chapterIdx >= 0 && chapterIdx < project.chapters.length - 1 ? project.chapters[chapterIdx + 1] : null

  const previewWork = studioProjectToWork(project)
  const shareUrl = chapterShareUrl(previewWork, chapterNumber)

  const parsedNum = isFreeMode ? 0 : Number(amountInput.replace(',', '.').replace(/\s+/g, ''))
  const nextMinorAmount = isFreeMode ? 0 : toMinorUnit(parsedNum, currency)
  const priceValidation = validateChapterPricing(isFreeMode, nextMinorAmount, currency)
  const isChapterLive = project.status === 'published' && chapter.status === 'published'
  const canShare = isChapterReadyToSell(project, chapter)
  const notReadyReason = getChapterNotReadyReason(project, chapter)
  const priceChanged =
    isFreeMode !== (chapter.isFree || chapter.priceAmount <= 0) ||
    nextMinorAmount !== chapter.priceAmount ||
    currency !== chapter.priceCurrency ||
    (offerPreview ? 2 : 0) !== (chapter.freePreviewPages ?? 0)

  const chapterRevisions = (project.priceHistory ?? []).filter(
    (rev) => !rev.chapterId || rev.chapterId === chapter.id,
  )

  const handleCopyShareUrl = async () => {
    if (!canShare) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      onNotify?.(`Lien de vente du chapitre ${chapterNumber} copié.`, 'success')
      window.setTimeout(() => setCopiedLink(false), 2200)
    } catch {
      setFeedback({ kind: 'ok', text: `Lien de vente : ${shareUrl}` })
    }
  }

  const handleSavePricing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!priceValidation.valid) {
      setFeedback({ kind: 'warn', text: priceValidation.reason ?? 'Tarif invalide.' })
      return
    }
    setSavingPrice(true)
    try {
      const res = await onReviseChapterPricing(project.id, chapter.id, {
        isFree: isFreeMode,
        priceAmount: isFreeMode ? 0 : nextMinorAmount,
        priceCurrency: currency,
        freePreviewPages: isFreeMode ? 0 : offerPreview ? 2 : 0,
        reason: revisionReason,
      })
      if (res.error) {
        setFeedback({ kind: 'warn', text: res.error })
      } else {
        const label = isFreeMode ? 'Gratuit' : formatChapterPrice(nextMinorAmount, currency)
        setFeedback({
          kind: 'ok',
          text: isChapterLive
            ? `Prix du chapitre mis à jour en direct (${label}). Aucune nouvelle modération Web Label requise.`
            : `Tarif du chapitre enregistré : ${label}.`,
        })
      }
    } finally {
      setSavingPrice(false)
    }
  }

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
      setFeedback({ kind: 'warn', text: 'Renseignez d’abord le titre et le créateur dans Fiche série.' })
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
      setFeedback({ kind: 'ok', text: 'Série transmise à Web Label pour sa 1re validation unique !' })
    } else {
      setFeedback({ kind: 'ok', text: 'Série publiée ! Vous pouvez partager votre lien de vente dès maintenant.' })
    }
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <StudioWorkHeader
        project={project}
        activeSection="chapters"
        chapterTitle={chapter.title.trim() || `Chapitre ${chapterNumber}`}
        onGoDashboard={onGoDashboard}
        onGoDetails={onGoDetails}
        onGoChapters={onGoChapters}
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

          <div className="studio-editor-stack">
            {/* 1. PRIX LIBRE & LIEN DE VENTE PARTAGEABLE (CHARIOW) */}
            <form className="studio-page-card tc-form" onSubmit={(e) => void handleSavePricing(e)} noValidate>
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
                    className={`chip-btn ${chapter.status === 'published' ? 'is-active' : ''}`}
                    aria-pressed={chapter.status === 'published'}
                    onClick={() => {
                      if (chapter.status !== 'published' && chapter.plates.length === 0) {
                        setFeedback({
                          kind: 'warn',
                          text: 'Ajoutez au moins une planche (images ou PDF) avant de passer ce chapitre en Publié.',
                        })
                        return
                      }
                      onUpdateChapter(project.id, chapter.id, {
                        status: chapter.status === 'published' ? 'draft' : 'published',
                      })
                    }}
                  >
                    {chapter.status === 'published' ? 'Statut : Publié' : 'Statut : Brouillon'}
                  </button>
                </div>
              </div>

              <div className="tc-field">
                <label htmlFor="ch-summary-input">Accroche commerciale (affichée sur la page de vente du chapitre)</label>
                <textarea
                  id="ch-summary-input"
                  rows={2}
                  maxLength={320}
                  placeholder="Ex. Dans ce Chapitre 1, découvrez l’affrontement qui déclenche toute l’histoire…"
                  value={chapter.summary}
                  onChange={(e) => onUpdateChapter(project.id, chapter.id, { summary: e.target.value })}
                />
              </div>

              <fieldset className="studio-fieldset">
                <legend style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Tag size={14} aria-hidden="true" />
                  Tarif de ce chapitre (100 % libre, sans plafond)
                </legend>
                <div className="pricing-mode-grid pricing-mode-grid--2">
                  <label className={`creation-mode-option ${isFreeMode ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="chapterPricing"
                      className="visually-hidden"
                      checked={isFreeMode}
                      onChange={() => {
                        setIsFreeMode(true)
                        setFeedback(null)
                      }}
                    />
                    <strong>{chapterNumber === 1 ? 'Gratuit (chapitre d’appel)' : 'Gratuit'}</strong>
                    <span>
                      {chapterNumber === 1
                        ? 'Idéal pour faire découvrir votre univers et lancer le bouche-à-oreille.'
                        : 'Accessible gratuitement à tous les lecteurs (chapitre offert ou bonus).'}
                    </span>
                  </label>
                  <label className={`creation-mode-option ${!isFreeMode ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="chapterPricing"
                      className="visually-hidden"
                      checked={!isFreeMode}
                      onChange={() => {
                        setIsFreeMode(false)
                        if (Number(amountInput) <= 0) setAmountInput(currency === 'XOF' ? '1700' : '2.99')
                        setFeedback(null)
                      }}
                    />
                    <strong>Payant à l’unité (prix libre)</strong>
                    <span>Le lecteur achète directement ce chapitre via votre lien de vente.</span>
                  </label>
                </div>
              </fieldset>

              {!isFreeMode && (
                <>
                  <div className="tc-form-row">
                    <div className="tc-field">
                      <label htmlFor="ch-currency-select">Devise de saisie</label>
                      <select
                        id="ch-currency-select"
                        value={currency}
                        onChange={(e) => {
                          const nextCur = e.target.value as Currency
                          setCurrency(nextCur)
                          if (nextCur === 'XOF' && Number(amountInput) < 50) setAmountInput('1700')
                          if (nextCur !== 'XOF' && Number(amountInput) >= 100) setAmountInput('2.99')
                        }}
                      >
                        <option value="XOF">F CFA (XOF)</option>
                        <option value="EUR">Euro (€)</option>
                        <option value="USD">Dollar ($)</option>
                      </select>
                    </div>
                    <div className="tc-field">
                      <label htmlFor="ch-price-input">
                        Prix du chapitre ({currency === 'XOF' ? 'F CFA' : currency === 'EUR' ? '€' : '$'})
                      </label>
                      <input
                        id="ch-price-input"
                        type="number"
                        min={currency === 'XOF' ? 50 : 0.01}
                        step={currency === 'XOF' ? 50 : 0.01}
                        inputMode="decimal"
                        value={amountInput}
                        onChange={(e) => {
                          setAmountInput(e.target.value)
                          setFeedback(null)
                        }}
                      />
                    </div>
                  </div>

                  <label className="studio-pdf-option" style={{ justifyContent: 'flex-start' }}>
                    <input
                      type="checkbox"
                      checked={offerPreview}
                      onChange={(e) => setOfferPreview(e.target.checked)}
                    />
                    <Eye size={14} aria-hidden="true" />
                    <span>
                      {chapterNumber === 1
                        ? 'Offrir un aperçu gratuit des 2 premières planches avant achat (recommandé pour vos pubs)'
                        : 'Offrir un aperçu gratuit des 2 premières planches avant achat'}
                    </span>
                  </label>
                </>
              )}

              {isChapterLive && priceChanged && priceValidation.valid && (
                <div className="tc-field">
                  <label htmlFor="ch-revision-reason">Motif de la révision tarifaire (enregistré dans l’historique)</label>
                  <select
                    id="ch-revision-reason"
                    value={revisionReason}
                    onChange={(e) => setRevisionReason(e.target.value)}
                  >
                    {REVISION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {!priceValidation.valid && (
                <div className="price-guard-error" role="alert">
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>{priceValidation.reason}</span>
                </div>
              )}

              <div className="studio-pricing-submit-row">
                <span className="studio-autosave">
                  Prix affiché au lecteur :{' '}
                  <strong>{isFreeMode ? 'Gratuit' : formatChapterPrice(nextMinorAmount, currency)}</strong>
                </span>
                {priceChanged ? (
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={savingPrice || !priceValidation.valid}
                  >
                    {savingPrice ? 'Enregistrement…' : 'Enregistrer le tarif'}
                  </button>
                ) : (
                  <span className="chapter-badge-free" role="status">
                    <Check size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                    Tarif enregistré
                  </span>
                )}
              </div>

              {/* SHAREABLE ADS SALES LINK BOX (ONLY WHEN READY TO SELL) */}
              {canShare ? (
                <div className="studio-live-price-banner studio-share-box">
                  <div className="studio-share-url-wrap">
                    <span className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Link2 size={13} aria-hidden="true" />
                      LIEN DE VENTE DIRECT (PUBS &amp; RÉSEAUX)
                    </span>
                    <input
                      type="text"
                      readOnly
                      aria-label="Lien de vente direct du chapitre"
                      className="studio-share-url-input"
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                  </div>
                  <div className="studio-share-actions">
                    <button
                      type="button"
                      className={`btn-secondary studio-card-btn ${copiedLink ? 'is-confirmed' : ''}`}
                      onClick={() => void handleCopyShareUrl()}
                    >
                      {copiedLink ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      {copiedLink ? 'Lien copié' : 'Copier le lien'}
                    </button>
                    <a
                      href={chapterSalesPath(previewWork, chapterNumber)}
                      className="btn-ghost studio-card-btn"
                      onClick={(e) => followInternalLink(e, () => onOpenChapterSales(previewWork, chapterNumber))}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Page de vente
                    </a>
                  </div>
                </div>
              ) : (
                <div className="weblabel-review-box" style={{ marginTop: 6 }}>
                  <ShieldCheck size={17} aria-hidden="true" />
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8, minWidth: 0, flex: '1 1 0' }}>
                    <span>
                      <strong>Lien de vente verrouillé (non prêt à la vente) :</strong> {notReadyReason}
                    </span>
                    {chapter.plates.length > 0 && chapter.status !== 'published' && (
                      <div>
                        <button
                          type="button"
                          className="btn-secondary studio-card-btn"
                          onClick={() => onUpdateChapter(project.id, chapter.id, { status: 'published' })}
                        >
                          Passer ce chapitre en « Publié »
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </form>

            {/* 2. PLANCHES DU CHAPITRE (IMAGES & PDF) */}
            <div className="studio-page-card studio-chapter-editor">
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
                  <p>Aucune planche dans ce chapitre. Importez vos images ou un PDF ci-dessus pour commencer.</p>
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

            {/* 3. HISTORIQUE DES RÉVISIONS TARIFAIRES (SI PRÉSENT) */}
            {chapterRevisions.length > 0 && (
              <section className="studio-page-card" aria-label="Historique des révisions de prix">
                <div className="studio-page-head">
                  <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <History size={18} aria-hidden="true" />
                    Historique des révisions tarifaires ({chapterRevisions.length})
                  </h2>
                </div>
                <div className="studio-revision-list">
                  {chapterRevisions.map((rev) => (
                    <div key={rev.id} className="studio-revision-item">
                      <div className="studio-revision-top">
                        <strong>
                          {formatChapterPrice(rev.previousAmount, rev.previousCurrency)} →{' '}
                          {formatChapterPrice(rev.nextAmount, rev.nextCurrency)}
                        </strong>
                        <span className="studio-autosave">{formatRevisionDate(rev.changedAt)}</span>
                      </div>
                      <p className="studio-revision-reason">{rev.reason}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </section>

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
