import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Package,
  Plus,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { StudioReadinessBar } from '../../components/StudioReadinessBar'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import type { Work } from '../../data/catalogTypes'
import { amountToXof, formatChapterPrice, type Currency } from '../../data/i18n'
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
  const [bundleEnabled, setBundleEnabled] = useState<boolean>(Boolean(project.bundleEnabled))
  const [bundleCurrency, setBundleCurrency] = useState<Currency>(project.bundlePriceCurrency ?? 'XOF')
  const [bundleAmountStr, setBundleAmountStr] = useState<string>(
    project.bundlePriceAmount && project.bundlePriceAmount > 0 ? String(project.bundlePriceAmount) : '',
  )
  const [savingBundle, setSavingBundle] = useState(false)

  const previewWork = studioProjectToWork(project)
  const paidChapters = project.chapters.filter((ch) => !ch.isFree && ch.priceAmount > 0)
  const publishedPaidChapters = paidChapters.filter((ch) => ch.status === 'published')
  const totalPaidXof = paidChapters.reduce((sum, ch) => sum + amountToXof(ch.priceAmount, ch.priceCurrency), 0)
  const parsedBundleAmount = Math.max(0, Math.round(Number(bundleAmountStr) || 0))
  const bundleXof = amountToXof(parsedBundleAmount, bundleCurrency)
  const bundleSavingsPct =
    totalPaidXof > 0 && bundleXof > 0 && bundleXof < totalPaidXof
      ? Math.round(((totalPaidXof - bundleXof) / totalPaidXof) * 100)
      : 0

  const handleSaveBundle = async () => {
    if (bundleEnabled && parsedBundleAmount <= 0) {
      setFeedback({
        kind: 'warn',
        text: 'Indiquez un prix supérieur à 0 pour activer le Pack Intégral de la série.',
      })
      return
    }
    setSavingBundle(true)
    try {
      const res = await onUpdateProject(project.id, {
        bundleEnabled,
        bundlePriceAmount: bundleEnabled ? parsedBundleAmount : 0,
        bundlePriceCurrency: bundleCurrency,
      })
      if (res.error) {
        setFeedback({ kind: 'warn', text: res.error })
      } else {
        const msg = bundleEnabled
          ? `Pack Intégral enregistré (${formatChapterPrice(parsedBundleAmount, bundleCurrency)}).`
          : 'Pack Intégral désactivé pour cette série.'
        setFeedback({ kind: 'ok', text: msg })
        onNotify?.(msg, 'success')
      }
    } finally {
      setSavingBundle(false)
    }
  }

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

          <div className="studio-page-card studio-bundle-card">
            <div className="studio-chapters-page-head">
              <div>
                <span className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Package size={13} aria-hidden="true" />
                  PACK INTÉGRAL DE LA SÉRIE
                </span>
                <h2>Vendre toute la série en un achat</h2>
                <p>
                  Proposez un tarif groupé aux lecteurs qui souhaitent débloquer tous les chapitres en une seule fois.
                  Le pack apparaît automatiquement sur votre fiche série dès que 2 chapitres payants sont publiés.
                </p>
              </div>
            </div>

            <label className="studio-bundle-toggle">
              <input
                type="checkbox"
                checked={bundleEnabled}
                onChange={(e) => setBundleEnabled(e.target.checked)}
              />
              <span>Activer le Pack Intégral pour cette série</span>
            </label>

            {bundleEnabled && (
              <div className="studio-bundle-fields">
                <div className="tc-field">
                  <label htmlFor="bundle-currency-select">Devise du pack</label>
                  <select
                    id="bundle-currency-select"
                    value={bundleCurrency}
                    onChange={(e) => setBundleCurrency(e.target.value as Currency)}
                  >
                    <option value="XOF">F CFA (XOF)</option>
                    <option value="EUR">Euro (€)</option>
                    <option value="USD">Dollar ($)</option>
                  </select>
                </div>

                <div className="tc-field">
                  <label htmlFor="bundle-amount-input">Prix du Pack Intégral</label>
                  <input
                    id="bundle-amount-input"
                    type="number"
                    min={1}
                    step={bundleCurrency === 'XOF' ? 100 : 1}
                    value={bundleAmountStr}
                    placeholder={bundleCurrency === 'XOF' ? 'Ex. 4000' : 'Ex. 6'}
                    onChange={(e) => setBundleAmountStr(e.target.value)}
                  />
                </div>
              </div>
            )}

            {bundleEnabled && (
              <p className="studio-bundle-hint">
                {paidChapters.length > 0 ? (
                  <>
                    Somme actuelle de vos {paidChapters.length} chapitre{paidChapters.length > 1 ? 's' : ''} payant
                    {paidChapters.length > 1 ? 's' : ''} :{' '}
                    <strong>{formatChapterPrice(totalPaidXof, 'XOF', bundleCurrency)}</strong>.
                    {bundleSavingsPct > 0
                      ? ` Ce pack offre ${bundleSavingsPct} % de remise aux lecteurs.`
                      : parsedBundleAmount > 0
                        ? ' Astuce : fixez un tarif légèrement inférieur à la somme des chapitres pour encourager le panier complet.'
                        : ''}
                    {publishedPaidChapters.length < 2
                      ? ' Publiez au moins 2 chapitres payants pour que le pack s’affiche sur la fiche publique.'
                      : ''}
                  </>
                ) : (
                  'Ajoutez au moins 2 chapitres payants publiés pour afficher le Pack Intégral sur la fiche publique.'
                )}
              </p>
            )}

            <div className="studio-bundle-actions">
              <button
                type="button"
                className="btn-primary"
                disabled={savingBundle}
                onClick={() => void handleSaveBundle()}
              >
                {savingBundle ? 'Enregistrement…' : 'Enregistrer le pack'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
