import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FileUp,
  FolderPlus,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  Scissors,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { COVER_PRESETS, type PricingModel, type SubscriptionCadence, type Work } from '../data/demoWorks'
import { formatWorkPrice, GENRES } from '../data/i18n'
import {
  getCadenceLabel,
  PURCHASE_PRICE_BOUNDS,
  studioProjectToWork,
  SUBSCRIPTION_CADENCE_RULES,
  validateCreatorPricing,
  type StudioChapter,
  type StudioPlate,
  type StudioProject,
} from '../data/studioTypes'
import { readImageAsDataUrl, sortFilesNaturally } from '../lib/imageResize'
import { slugify } from '../lib/routing'
import { exportPlatesToPdf } from '../lib/studioPdf'
import { extractPdfToPlates } from '../lib/studioPdfImport'

export type StudioTab = 'details' | 'chapters'

type CreatorStudioProps = {
  projects: StudioProject[]
  activeTab: StudioTab
  onChangeTab: (tab: StudioTab) => void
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

function formatSavedTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts))
  } catch {
    return 'à l’instant'
  }
}

export function CreatorStudio({
  projects,
  activeTab,
  onChangeTab,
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
}: CreatorStudioProps) {
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id ?? '')
  const [activeChapterId, setActiveChapterId] = useState<string>(() => projects[0]?.chapters[0]?.id ?? '')
  const [isDragging, setIsDragging] = useState(false)
  const [splitDoubleSpreads, setSplitDoubleSpreads] = useState(true)
  const [importProgress, setImportProgress] = useState<string | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'info' | 'warn'; text: string } | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const previewTitleId = useId()
  const feedbackRef = useRef<HTMLDivElement>(null)

  const project = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId],
  )

  const activeChapter = useMemo(() => {
    if (!project) return null
    return project.chapters.find((c) => c.id === activeChapterId) ?? project.chapters[0] ?? null
  }, [project, activeChapterId])

  const priceCheck = useMemo(() => {
    if (!project) return { valid: true }
    return validateCreatorPricing(project.pricingModel, project.price, project.subscriptionCadence)
  }, [project])

  useEffect(() => {
    const dialog = previewDialogRef.current
    if (!dialog) return
    if (previewOpen) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [previewOpen])

  const notify = (kind: 'ok' | 'info' | 'warn', text: string) => {
    setFeedback({ kind, text })
    window.requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  const handleCreateProject = () => {
    const created = onCreateProject()
    setActiveProjectId(created.id)
    setActiveChapterId(created.chapters[0]?.id ?? '')
    onChangeTab('details')
    notify('ok', 'Nouveau brouillon créé. Complétez sa fiche et sa tarification puis importez vos planches ou PDF.')
  }

  const handleSelectProject = (next: StudioProject) => {
    setActiveProjectId(next.id)
    setActiveChapterId(next.chapters[0]?.id ?? '')
    setFeedback(null)
  }

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!project) return
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      notify('warn', 'Veuillez sélectionner une image JPG, PNG ou WebP pour la couverture.')
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, 640, 0.84)
      onUpdateProject(project.id, { coverImage: dataUrl })
      notify('ok', `Couverture « ${file.name} » importée et enregistrée dans votre brouillon.`)
    } catch {
      notify('warn', 'Impossible de lire cette image. Essayez un fichier JPG, PNG ou WebP.')
    }
  }

  const processChapterFiles = async (fileList: FileList | File[]) => {
    if (!project || !activeChapter) return
    const files = sortFilesNaturally(Array.from(fileList))
    if (files.length === 0) return

    const pdfFiles = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
    const imageFiles = files.filter((f) => f.type.startsWith('image/'))

    if (pdfFiles.length === 0 && imageFiles.length === 0) {
      notify('warn', 'Formats acceptés : images JPG, PNG, WebP ou fichier PDF.')
      return
    }

    const remainingSlots = Math.max(0, 40 - activeChapter.plates.length)
    if (remainingSlots <= 0) {
      notify('warn', 'Ce chapitre a atteint la limite de 40 planches. Créez un chapitre suivant pour continuer.')
      return
    }

    const addedPlates: StudioPlate[] = []
    let splitSpreadsCount = 0
    let blankHintsCount = 0

    try {
      // 1. Real PDF extraction via pdfjs-dist (uniform 720px plates, optional double-page split, blank check)
      for (const pdfFile of pdfFiles) {
        setImportProgress(`Lecture du PDF « ${pdfFile.name} »…`)
        const result = await extractPdfToPlates(pdfFile, {
          splitDoubleSpreads,
          remainingSlots: Math.max(1, remainingSlots - addedPlates.length),
          onProgress: (current, total) => setImportProgress(`Extraction PDF : page ${current} / ${total}…`),
        })
        splitSpreadsCount += result.splitSpreads
        blankHintsCount += result.blankHints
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

      // 2. Direct images (JPG / PNG / WebP) normalized to uniform 720px width
      if (imageFiles.length > 0) {
        const cap = Math.max(0, remainingSlots - addedPlates.length)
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
        onAddPlates(project.id, activeChapter.id, addedPlates)
        const details: string[] = [
          `${addedPlates.length} planche${addedPlates.length > 1 ? 's' : ''} prête${addedPlates.length > 1 ? 's' : ''} dans « ${activeChapter.title} »`,
        ]
        if (splitSpreadsCount > 0) {
          details.push(`${splitSpreadsCount} double${splitSpreadsCount > 1 ? 's' : ''} page${splitSpreadsCount > 1 ? 's' : ''} découpée${splitSpreadsCount > 1 ? 's' : ''} pour mobile`)
        }
        if (blankHintsCount > 0) {
          details.push(`${blankHintsCount} page${blankHintsCount > 1 ? 's' : ''} quasi blanche${blankHintsCount > 1 ? 's' : ''} repérée${blankHintsCount > 1 ? 's' : ''} (supprimable en 1 clic)`)
        }
        notify('ok', `${details.join(' · ')}.`)
      }
    } catch (err) {
      notify(
        'warn',
        err instanceof Error ? err.message : 'Un fichier n’a pas pu être importé. Vérifiez son format PDF ou image.',
      )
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

  const handleAddSamplePlates = () => {
    if (!project || !activeChapter) return
    const now = Date.now()
    const samples: StudioPlate[] = [
      { id: `pl-${now}-1`, src: '/artworks/page-niani-01.jpg', name: 'planche-01.jpg', origin: 'preset' },
      { id: `pl-${now}-2`, src: project.coverImage || '/artworks/cover-niani.jpg', name: 'planche-02.jpg', origin: 'preset' },
      { id: `pl-${now}-3`, src: '/artworks/cover-kora.jpg', name: 'planche-03.jpg', origin: 'preset' },
    ]
    onAddPlates(project.id, activeChapter.id, samples)
    notify('ok', '3 planches d’exemple ajoutées au chapitre pour tester le lecteur et l’export PDF.')
  }

  const handlePublishProject = () => {
    if (!project) return
    if (!project.title.trim() || !project.creator.trim()) {
      onChangeTab('details')
      notify('warn', 'Ajoutez au minimum un titre et un nom de créateur dans « Fiche & Tarifs » avant de publier.')
      return
    }
    if (!priceCheck.valid) {
      onChangeTab('details')
      notify('warn', priceCheck.reason ?? 'Veuillez ajuster la tarification aux standards Web Label avant de publier.')
      return
    }
    const hasPlates = project.chapters.some((c) => c.plates.length > 0)
    if (!hasPlates) {
      onChangeTab('chapters')
      notify('warn', 'Importez au moins une planche (images ou PDF) dans un chapitre avant de publier.')
      return
    }

    const hasPublishedChapter = project.chapters.some((c) => c.status === 'published')
    const updatedChapters = hasPublishedChapter
      ? project.chapters
      : project.chapters.map((ch, idx) => (idx === 0 ? { ...ch, status: 'published' as const } : ch))

    onUpdateProject(project.id, { status: 'published', chapters: updatedChapters })
    notify(
      'ok',
      'Œuvre publiée dans le prototype ! Elle est visible dans Rechercher avec sa tarification (les chapitres en Brouillon restent privés).',
    )
  }

  const handleExportPdf = async (titleForFile: string, plateSources: string[]) => {
    if (plateSources.length === 0) {
      notify('warn', 'Ajoutez d’abord des planches pour générer un PDF téléchargeable.')
      return
    }
    setExportingPdf(true)
    try {
      await exportPlatesToPdf(`${slugify(titleForFile)}.pdf`, plateSources)
      notify('ok', `PDF « ${slugify(titleForFile)}.pdf » généré et téléchargé (${plateSources.length} pages).`)
    } catch {
      notify('warn', 'Impossible de générer le PDF pour ces planches.')
    } finally {
      setExportingPdf(false)
    }
  }

  const handlePricingModelChange = (nextModel: PricingModel) => {
    if (!project) return
    if (nextModel === 'free') {
      onUpdateProject(project.id, { pricingModel: 'free', price: 0 })
    } else if (nextModel === 'purchase') {
      onUpdateProject(project.id, {
        pricingModel: 'purchase',
        price: project.price >= PURCHASE_PRICE_BOUNDS.minEur && project.price <= PURCHASE_PRICE_BOUNDS.maxEur ? project.price : 2.99,
      })
    } else {
      const rule =
        SUBSCRIPTION_CADENCE_RULES.find((r) => r.id === project.subscriptionCadence) ?? SUBSCRIPTION_CADENCE_RULES[1]
      onUpdateProject(project.id, {
        pricingModel: 'subscription',
        subscriptionCadence: rule.id,
        price: rule.recommendedEur,
      })
    }
  }

  const liveWorkPreview = useMemo(() => (project ? studioProjectToWork(project) : null), [project])

  if (!project) {
    return (
      <div className="panel-card studio-empty-card">
        <h2>Votre Studio Créateur est prêt</h2>
        <p>Créez votre premier brouillon d’œuvre et importez vos planches (images ou PDF).</p>
        <button type="button" className="btn-primary" onClick={handleCreateProject}>
          <FolderPlus size={17} aria-hidden="true" />
          Créer ma première œuvre
        </button>
      </div>
    )
  }

  const publishedChaptersCount = project.chapters.filter((c) => c.status === 'published').length
  const currentCadenceRule =
    SUBSCRIPTION_CADENCE_RULES.find((r) => r.id === project.subscriptionCadence) ?? SUBSCRIPTION_CADENCE_RULES[1]

  return (
    <div className="studio-workspace" id="creator-studio">
      {/* LEFT RAIL — MES ŒUVRES (BROUILLONS & PUBLIÉES) */}
      <aside className="studio-sidebar" aria-label="Mes œuvres dans le studio">
        <div className="studio-sidebar-head">
          <div>
            <span className="section-kicker">MES ŒUVRES</span>
            <h2>Brouillons &amp; séries</h2>
          </div>
          <button type="button" className="btn-primary studio-new-btn" onClick={handleCreateProject}>
            <Plus size={16} aria-hidden="true" />
            Nouvelle
          </button>
        </div>

        <div className="studio-project-list">
          {projects.map((item) => {
            const isSelected = item.id === project.id
            const plateCount = item.chapters.reduce((s, c) => s + c.plates.length, 0)
            return (
              <button
                key={item.id}
                type="button"
                className={`studio-project-item ${isSelected ? 'is-active' : ''}`}
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => handleSelectProject(item)}
              >
                <span className="studio-project-thumb">
                  <img src={item.coverImage} alt="" width={84} height={124} />
                </span>
                <span className="studio-project-meta">
                  <strong>{item.title.trim() || 'Sans titre'}</strong>
                  <span className="studio-project-sub">
                    {item.chapters.length} ch. · {plateCount} pl.
                  </span>
                  <span className="studio-project-pills">
                    <span
                      className={`studio-status-pill ${item.status === 'published' ? 'is-published' : 'is-draft'}`}
                    >
                      {item.status === 'published' ? 'Publiée' : 'Brouillon'}
                    </span>
                    <span className="studio-pricing-mini">
                      {item.pricingModel === 'free'
                        ? 'Gratuit'
                        : item.pricingModel === 'subscription'
                          ? `${formatWorkPrice(item.price)}/mois`
                          : formatWorkPrice(item.price)}
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      {/* MAIN STUDIO PANEL */}
      <div className="studio-main">
        {/* Top Studio Bar */}
        <div className="studio-topbar">
          <div className="studio-topbar-title">
            <div className="studio-topbar-badges">
              <span className={`studio-status-pill ${project.status === 'published' ? 'is-published' : 'is-draft'}`}>
                {project.status === 'published' ? 'Publiée (prototype N1)' : 'Brouillon privé'}
              </span>
              <span className="studio-autosave">
                Enregistré automatiquement · {formatSavedTime(project.updatedAt)}
              </span>
            </div>
            <h2>{project.title.trim() || 'Nouvelle œuvre'}</h2>
          </div>

          <div className="studio-topbar-actions">
            {project.status === 'published' && liveWorkPreview ? (
              <>
                <button type="button" className="btn-secondary" onClick={() => onOpenWork(liveWorkPreview)}>
                  <Eye size={16} aria-hidden="true" />
                  Voir la fiche
                </button>
                <button type="button" className="btn-primary" onClick={() => onOpenReader(liveWorkPreview, 1)}>
                  <BookOpen size={16} aria-hidden="true" />
                  Lire
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    onUpdateProject(project.id, { status: 'draft' })
                    notify('info', 'Œuvre repassée en brouillon privé (retirée du catalogue public).')
                  }}
                >
                  Repasser en brouillon
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-gold"
                disabled={!priceCheck.valid}
                onClick={handlePublishProject}
              >
                <Send size={16} aria-hidden="true" />
                Publier l’œuvre
              </button>
            )}
          </div>
        </div>

        {storageWarning && (
          <div className="weblabel-review-box" role="alert">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>{storageWarning}</span>
          </div>
        )}

        {/* Studio Navigation Tabs (2 clean, focused tabs — ZERO AI) */}
        <div className="studio-tabs" role="tablist" aria-label="Outils du studio créateur">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'details'}
            className={`studio-tab-btn ${activeTab === 'details' ? 'is-active' : ''}`}
            onClick={() => onChangeTab('details')}
          >
            <FileText size={16} aria-hidden="true" />
            Fiche &amp; Tarifs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chapters'}
            className={`studio-tab-btn ${activeTab === 'chapters' ? 'is-active' : ''}`}
            onClick={() => onChangeTab('chapters')}
          >
            <Layers size={16} aria-hidden="true" />
            Chapitres &amp; Planches ({project.chapters.length})
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            ref={feedbackRef}
            role="status"
            className={feedback.kind === 'warn' ? 'weblabel-review-box' : 'tc-dialog-notice'}
            style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}
          >
            <span style={{ flex: '1 1 0', minWidth: 0 }}>
              <CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
              {feedback.text}
            </span>
            <button
              type="button"
              className="btn-ghost"
              style={{ flexShrink: 0, minHeight: 30, padding: '0 8px', fontSize: 12 }}
              aria-label="Fermer le message"
              onClick={() => setFeedback(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* ================================================================
            TAB 1 : FICHE, TARIFS & ABONNEMENTS (AVEC GARDE-FOU WEB LABEL)
           ================================================================ */}
        {activeTab === 'details' && (
          <div className="studio-details-grid">
            <div className="tc-form">
              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="studio-title">Titre de l’œuvre</label>
                  <input
                    id="studio-title"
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
                  maxLength={280}
                  placeholder="Présentez votre univers et l’enjeu de l’histoire en deux ou trois phrases."
                  value={project.summary}
                  onChange={(e) => onUpdateProject(project.id, { summary: e.target.value })}
                />
              </div>

              {/* 3-MODE PRICING & SUBSCRIPTION MODULE */}
              <div className="studio-pricing-section">
                <div className="tc-field">
                  <label>Modèle d’accès &amp; tarification</label>
                  <div className="pricing-mode-grid" role="radiogroup" aria-label="Modèle d’accès">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={project.pricingModel === 'free'}
                      className={`creation-mode-option ${project.pricingModel === 'free' ? 'is-selected' : ''}`}
                      onClick={() => handlePricingModelChange('free')}
                    >
                      <strong>Gratuit</strong>
                      <span>Accès libre à tous les chapitres publiés.</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={project.pricingModel === 'purchase'}
                      className={`creation-mode-option ${project.pricingModel === 'purchase' ? 'is-selected' : ''}`}
                      onClick={() => handlePricingModelChange('purchase')}
                    >
                      <strong>Achat définitif</strong>
                      <span>Paiement unique · jusqu’à 9,99 € max.</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={project.pricingModel === 'subscription'}
                      className={`creation-mode-option ${project.pricingModel === 'subscription' ? 'is-selected' : ''}`}
                      onClick={() => handlePricingModelChange('subscription')}
                    >
                      <strong>Abonnement lecteur</strong>
                      <span>Tarif mensuel + rythme de chapitres.</span>
                    </button>
                  </div>
                </div>

                {project.pricingModel === 'purchase' && (
                  <div className="tc-field">
                    <label htmlFor="studio-price">
                      Tarif d’achat définitif (€ · entre 0,99 € et 9,99 €)
                    </label>
                    <input
                      id="studio-price"
                      type="number"
                      min={0}
                      max={99}
                      step={0.01}
                      inputMode="decimal"
                      value={project.price}
                      onChange={(e) => {
                        const val = Number(e.target.value.replace(',', '.'))
                        onUpdateProject(project.id, { price: Number.isFinite(val) ? Math.max(0, val) : 0 })
                      }}
                    />
                  </div>
                )}

                {project.pricingModel === 'subscription' && (
                  <div className="tc-form-row">
                    <div className="tc-field">
                      <label htmlFor="studio-cadence">Rythme inclus pour l’abonné</label>
                      <select
                        id="studio-cadence"
                        value={project.subscriptionCadence}
                        onChange={(e) =>
                          onUpdateProject(project.id, {
                            subscriptionCadence: e.target.value as SubscriptionCadence,
                          })
                        }
                      >
                        {SUBSCRIPTION_CADENCE_RULES.map((rule) => (
                          <option key={rule.id} value={rule.id}>
                            {rule.label} (max {rule.maxEur.toFixed(2).replace('.', ',')} €/mois)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tc-field">
                      <label htmlFor="studio-price">
                        Tarif mensuel (€ / mois · max {currentCadenceRule.maxEur.toFixed(2).replace('.', ',')} €)
                      </label>
                      <input
                        id="studio-price"
                        type="number"
                        min={0}
                        max={99}
                        step={0.01}
                        inputMode="decimal"
                        value={project.price}
                        onChange={(e) => {
                          const val = Number(e.target.value.replace(',', '.'))
                          onUpdateProject(project.id, { price: Number.isFinite(val) ? Math.max(0, val) : 0 })
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* LIVE WEB LABEL PRICE STANDARDS MODERATION BOX */}
                {!priceCheck.valid ? (
                  <div className="price-guard-error" role="alert">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <div>
                      <strong>Tarification refusée par les standards Web Label</strong>
                      <p>{priceCheck.reason}</p>
                    </div>
                  </div>
                ) : (
                  project.pricingModel !== 'free' && (
                    <div className="price-guard-ok" role="status">
                      <CheckCircle2 size={17} aria-hidden="true" />
                      <span>
                        Tarif conforme aux standards Afrocomics (
                        {project.pricingModel === 'subscription'
                          ? `${formatWorkPrice(project.price)} / mois · ${getCadenceLabel(project.subscriptionCadence)}`
                          : `${formatWorkPrice(project.price)} en achat définitif`}
                        ).
                      </span>
                    </div>
                  )
                )}
              </div>

              <div className="weblabel-review-box">
                <ShieldCheck size={18} aria-hidden="true" />
                <span>
                  <strong>Validation unique Web Label à la 1re mise en ligne :</strong> lorsqu’une nouvelle œuvre est
                  publiée pour la première fois, Web Label vérifie sa qualité, sa légitimité anti-arnaque et le respect
                  de nos standards de prix (contrôlés aussi côté serveur en N2). Une fois validée, vos chapitres
                  suivants paraissent directement.
                </span>
              </div>

              <div className="studio-details-footer">
                <button type="button" className="btn-secondary" onClick={() => onChangeTab('chapters')}>
                  Gérer les chapitres &amp; planches
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                {projects.length > 1 && (
                  <button
                    type="button"
                    className="btn-ghost studio-danger-btn"
                    onClick={() => {
                      const remaining = projects.filter((p) => p.id !== project.id)
                      onDeleteProject(project.id)
                      if (remaining[0]) handleSelectProject(remaining[0])
                      notify('info', 'Brouillon supprimé du studio local.')
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Supprimer ce brouillon
                  </button>
                )}
              </div>
            </div>

            {/* Live Card & Cover Upload Column */}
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
                      {project.pricingModel === 'free'
                        ? 'Gratuit'
                        : project.pricingModel === 'subscription'
                          ? `${formatWorkPrice(project.price)}/mois`
                          : formatWorkPrice(project.price)}
                    </strong>
                  </div>
                </div>
              </div>

              <label className="studio-cover-upload-btn">
                <ImagePlus size={16} aria-hidden="true" />
                <span>Importer ma couverture (JPG / PNG / WebP)</span>
                <input type="file" accept="image/*" hidden onChange={handleCoverUpload} />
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
        )}

        {/* ================================================================
            TAB 2 : CHAPITRES & PLANCHES (IMPORT IMAGES + CONVERSION PDF RÉELLE)
           ================================================================ */}
        {activeTab === 'chapters' && (
          <div className="studio-chapters-layout">
            {/* Chapter Table of Contents */}
            <div className="studio-toc">
              <div className="studio-toc-head">
                <strong>Table des chapitres</strong>
                <button
                  type="button"
                  className="btn-secondary studio-add-ch-btn"
                  onClick={() => {
                    const created = onAddChapter(project.id)
                    setActiveChapterId(created.id)
                    notify('ok', `${created.title} ajouté en brouillon.`)
                  }}
                >
                  <Plus size={15} aria-hidden="true" />
                  Chapitre
                </button>
              </div>

              <div className="studio-toc-list">
                {project.chapters.map((ch, idx) => {
                  const isCurrent = ch.id === activeChapter?.id
                  return (
                    <div key={ch.id} className={`studio-toc-row ${isCurrent ? 'is-active' : ''}`}>
                      <button
                        type="button"
                        className="studio-toc-select"
                        onClick={() => setActiveChapterId(ch.id)}
                      >
                        <span className="chapter-num">CH.{String(idx + 1).padStart(2, '0')}</span>
                        <span className="studio-toc-info">
                          <strong>{ch.title.trim() || `Chapitre ${idx + 1}`}</strong>
                          <span>
                            {ch.plates.length} planche{ch.plates.length > 1 ? 's' : ''} ·{' '}
                            {ch.isFree ? 'Gratuit' : 'Abonnés / Payant'}
                          </span>
                        </span>
                        <span className={`studio-status-pill ${ch.status === 'published' ? 'is-published' : 'is-draft'}`}>
                          {ch.status === 'published' ? 'Publié' : 'Brouillon'}
                        </span>
                      </button>

                      <div className="studio-toc-controls">
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label="Monter le chapitre"
                          disabled={idx === 0}
                          onClick={() => onMoveChapter(project.id, ch.id, -1)}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label="Descendre le chapitre"
                          disabled={idx === project.chapters.length - 1}
                          onClick={() => onMoveChapter(project.id, ch.id, 1)}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-mini"
                          aria-label={ch.status === 'published' ? 'Mettre en brouillon' : 'Publier ce chapitre'}
                          title={ch.status === 'published' ? 'Repasser en brouillon' : 'Marquer publié'}
                          onClick={() =>
                            onUpdateChapter(project.id, ch.id, {
                              status: ch.status === 'published' ? 'draft' : 'published',
                            })
                          }
                        >
                          {ch.status === 'published' ? <Unlock size={13} /> : <Lock size={13} />}
                        </button>
                        {project.chapters.length > 1 && (
                          <button
                            type="button"
                            className="studio-icon-mini studio-icon-mini--danger"
                            aria-label="Supprimer le chapitre"
                            onClick={() => {
                              const nextChapters = project.chapters.filter((c) => c.id !== ch.id)
                              onDeleteChapter(project.id, ch.id)
                              if (isCurrent && nextChapters[0]) setActiveChapterId(nextChapters[0].id)
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Active Chapter Editor & Real PDF/Image Importer */}
            {activeChapter && (
              <div className="studio-chapter-editor">
                <div className="studio-chapter-editor-head">
                  <div className="tc-field" style={{ flex: '1 1 220px' }}>
                    <label htmlFor="ch-title-input">Titre du chapitre</label>
                    <input
                      id="ch-title-input"
                      maxLength={80}
                      value={activeChapter.title}
                      onChange={(e) => onUpdateChapter(project.id, activeChapter.id, { title: e.target.value })}
                    />
                  </div>

                  <div className="studio-chapter-toggles">
                    <button
                      type="button"
                      className={`chip-btn ${activeChapter.isFree ? 'is-active' : ''}`}
                      onClick={() => onUpdateChapter(project.id, activeChapter.id, { isFree: !activeChapter.isFree })}
                    >
                      {activeChapter.isFree ? 'Aperçu gratuit' : 'Accès payant'}
                    </button>
                    <button
                      type="button"
                      className={`chip-btn ${activeChapter.status === 'published' ? 'is-active' : ''}`}
                      onClick={() =>
                        onUpdateChapter(project.id, activeChapter.id, {
                          status: activeChapter.status === 'published' ? 'draft' : 'published',
                        })
                      }
                    >
                      {activeChapter.status === 'published' ? 'Statut : Publié' : 'Statut : Brouillon'}
                    </button>
                  </div>
                </div>

                {/* Drag & Drop + Real PDF-to-Plates & Multi-Image Importer */}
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
                    <strong>Importez vos images ou votre fichier PDF</strong>
                    <p>
                      Les images (JPG, PNG, WebP) sont triées automatiquement et les PDF (jusqu’à 30 Mo / 40 pages)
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
                      <span>{importProgress ?? 'Choisir images ou PDF'}</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        multiple
                        hidden
                        disabled={Boolean(importProgress)}
                        onChange={(e) => {
                          if (e.target.files) void processChapterFiles(e.target.files)
                          e.target.value = ''
                        }}
                      />
                    </label>
                    <button type="button" className="btn-secondary" onClick={handleAddSamplePlates}>
                      + Planches démo
                    </button>
                  </div>
                </div>

                {/* Plates Grid & Action Toolbar */}
                <div className="studio-plates-bar">
                  <span>
                    <strong>{activeChapter.plates.length}</strong> planche{activeChapter.plates.length > 1 ? 's' : ''}{' '}
                    dans ce chapitre (max 40)
                  </span>
                  <div className="studio-plates-bar-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={activeChapter.plates.length === 0}
                      onClick={() => setPreviewOpen(true)}
                    >
                      <Eye size={15} aria-hidden="true" />
                      Aperçu Lecteur
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={activeChapter.plates.length === 0 || exportingPdf}
                      onClick={() =>
                        void handleExportPdf(
                          `${project.title}-${activeChapter.title}`,
                          activeChapter.plates.map((p) => p.src),
                        )
                      }
                    >
                      <Download size={15} aria-hidden="true" />
                      {exportingPdf ? 'Export…' : 'Exporter en PDF'}
                    </button>
                  </div>
                </div>

                {activeChapter.plates.length === 0 ? (
                  <div className="studio-plates-empty">
                    <p>Aucune planche dans ce chapitre. Glissez vos images ou un PDF ci-dessus pour commencer.</p>
                  </div>
                ) : (
                  <div className="studio-plates-grid">
                    {activeChapter.plates.map((plate, idx) => (
                      <div key={plate.id} className="studio-plate-card">
                        <div className="studio-plate-thumb">
                          <img src={plate.src} alt={`Planche ${idx + 1}`} width={320} height={480} loading="lazy" />
                          <span className="studio-plate-num">P.{String(idx + 1).padStart(2, '0')}</span>
                          {plate.maybeBlank ? (
                            <span className="studio-plate-origin studio-plate-origin--warn">Blanche ?</span>
                          ) : plate.origin === 'pdf' ? (
                            <span className="studio-plate-origin">
                              {plate.fromDoubleSpread ? 'PDF ½' : 'PDF'}
                            </span>
                          ) : null}
                        </div>
                        <div className="studio-plate-actions">
                          <button
                            type="button"
                            className="studio-icon-mini"
                            aria-label="Déplacer la planche vers la gauche"
                            disabled={idx === 0}
                            onClick={() => onMovePlate(project.id, activeChapter.id, plate.id, -1)}
                          >
                            <ArrowLeft size={13} />
                          </button>
                          <button
                            type="button"
                            className="studio-icon-mini"
                            aria-label="Déplacer la planche vers la droite"
                            disabled={idx === activeChapter.plates.length - 1}
                            onClick={() => onMovePlate(project.id, activeChapter.id, plate.id, 1)}
                          >
                            <ArrowRight size={13} />
                          </button>
                          <button
                            type="button"
                            className="studio-icon-mini studio-icon-mini--danger"
                            aria-label="Retirer la planche"
                            onClick={() => onDeletePlate(project.id, activeChapter.id, plate.id)}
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
                    placeholder="Idées de dialogues, rappels de mise en scène ou note de fin de chapitre…"
                    value={activeChapter.authorNote}
                    onChange={(e) => onUpdateChapter(project.id, activeChapter.id, { authorNote: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SEAMLESS READER PREVIEW <dialog> */}
      <dialog
        ref={previewDialogRef}
        className="tc-dialog studio-preview-dialog"
        aria-labelledby={previewTitleId}
        onClose={() => setPreviewOpen(false)}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {activeChapter && (
          <div className="tc-dialog-inner">
            <div className="tc-dialog-header">
              <div>
                <span className="section-kicker">APERÇU LECTEUR CONTINU</span>
                <h1 id={previewTitleId}>{activeChapter.title}</h1>
              </div>
              <form method="dialog">
                <button type="submit" className="tc-dialog-close" aria-label="Fermer l’aperçu">
                  <X size={18} />
                </button>
              </form>
            </div>

            <div className="studio-preview-strip">
              {activeChapter.plates.map((plate, idx) => (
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
        )}
      </dialog>
    </div>
  )
}
