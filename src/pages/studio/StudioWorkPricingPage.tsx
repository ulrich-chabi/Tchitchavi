import { AlertTriangle, CheckCircle2, History, RefreshCw, TrendingDown, TrendingUp, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { StudioWorkHeader } from '../../components/StudioWorkHeader'
import type { PricingModel, SubscriptionCadence, Work } from '../../data/demoWorks'
import { formatWorkPrice } from '../../data/i18n'
import {
  formatPricingSummary,
  getCadenceLabel,
  getSubscriberPolicyLabel,
  SUBSCRIPTION_CADENCE_OPTIONS,
  validateCreatorPricing,
  type StudioProject,
  type StudioWorkStatus,
  type SubscriberPricePolicy,
} from '../../data/studioTypes'

type StudioWorkPricingPageProps = {
  project: StudioProject
  onUpdateProject: (
    projectId: string,
    patch: Partial<StudioProject>,
  ) => Promise<{ status?: StudioWorkStatus; error: string | null }>
  onRevisePricing: (
    projectId: string,
    input: {
      pricingModel: PricingModel
      price: number
      subscriptionCadence: SubscriptionCadence
      reason: string
      subscriberPolicy?: SubscriberPricePolicy
    },
  ) => Promise<{ error: string | null }>
  onGoDashboard: () => void
  onGoDetails: (workId: string) => void
  onGoChapters: (workId: string) => void
  onGoPricing: (workId: string) => void
  onOpenPublicWork: (work: Work) => void
  onOpenReader: (work: Work, startPage?: number) => void
}

const REVISION_REASONS = [
  'Ajustement inflation / coûts de création',
  'Offre promotionnelle temporaire',
  'Évolution de la série (plus de chapitres)',
  'Changement de modèle d’accès',
] as const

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

export function StudioWorkPricingPage({
  project,
  onUpdateProject,
  onRevisePricing,
  onGoDashboard,
  onGoDetails,
  onGoChapters,
  onGoPricing,
  onOpenPublicWork,
  onOpenReader,
}: StudioWorkPricingPageProps) {
  const [model, setModel] = useState<PricingModel>(project.pricingModel)
  const [priceText, setPriceText] = useState<string>(project.price > 0 ? String(project.price) : '2.99')
  const [cadence, setCadence] = useState<SubscriptionCadence>(project.subscriptionCadence)
  const [subscriberPolicy, setSubscriberPolicy] = useState<SubscriberPricePolicy>(
    project.subscriberPricePolicy ?? 'notice-30d',
  )
  const [reason, setReason] = useState<string>(REVISION_REASONS[0])
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)

  const parsedPrice = model === 'free' ? 0 : Number(priceText.replace(',', '.'))
  const cleanPrice = Number.isFinite(parsedPrice) ? Math.round(parsedPrice * 100) / 100 : 0
  const validation = validateCreatorPricing(model, cleanPrice)

  const isPublished = project.status === 'published'
  const currentPrice = project.pricingModel === 'free' ? 0 : project.price
  const priceDelta = Math.round((cleanPrice - currentPrice) * 100) / 100
  const hasChanges =
    model !== project.pricingModel ||
    Math.round(cleanPrice * 100) !== Math.round(currentPrice * 100) ||
    (model === 'subscription' && cadence !== project.subscriptionCadence)

  const isSubscriptionIncrease =
    isPublished &&
    (project.pricingModel === 'subscription' || model === 'subscription') &&
    model === 'subscription' &&
    priceDelta > 0

  const isPriceDrop = isPublished && priceDelta < 0 && model !== 'free'

  const handleSelectModel = (nextModel: PricingModel) => {
    setModel(nextModel)
    setFeedback(null)
    if (nextModel === 'free') {
      setPriceText('0')
    } else if (nextModel === 'purchase') {
      if (cleanPrice <= 0) setPriceText('2.99')
    } else {
      const opt = SUBSCRIPTION_CADENCE_OPTIONS.find((c) => c.id === cadence) ?? SUBSCRIPTION_CADENCE_OPTIONS[1]
      if (cleanPrice <= 0) setPriceText(String(opt.suggestedEur))
    }
  }

  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validation.valid) {
      setFeedback({ kind: 'warn', text: validation.reason ?? 'Veuillez saisir un tarif valide.' })
      return
    }

    const effectivePolicy: SubscriberPricePolicy | undefined =
      model === 'subscription'
        ? isPriceDrop
          ? 'immediate-drop'
          : subscriberPolicy
        : undefined

    setSaving(true)
    try {
      const res = await onRevisePricing(project.id, {
        pricingModel: model,
        price: model === 'free' ? 0 : cleanPrice,
        subscriptionCadence: cadence,
        reason,
        subscriberPolicy: effectivePolicy,
      })

      if (res.error) {
        setFeedback({ kind: 'warn', text: res.error })
        return
      }

      setFeedback({
        kind: 'ok',
        text: isPublished
          ? `Nouveau tarif appliqué en ligne : ${formatPricingSummary(model, model === 'free' ? 0 : cleanPrice, cadence)}. Aucune nouvelle modération Web Label requise.`
          : `Tarification enregistrée : ${formatPricingSummary(model, model === 'free' ? 0 : cleanPrice, cadence)}.`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleQuickPublish = async () => {
    if (!project.title.trim() || !project.creator.trim()) {
      setFeedback({ kind: 'warn', text: 'Complétez d’abord le titre et le créateur dans la section Fiche.' })
      return
    }
    if (!project.chapters.some((c) => c.plates.length > 0)) {
      setFeedback({ kind: 'warn', text: 'Ajoutez au moins une planche dans la section Chapitres avant de publier.' })
      return
    }
    const desired: StudioWorkStatus = project.firstApprovedAt ? 'published' : 'pending_review'
    const res = await onUpdateProject(project.id, { status: desired })
    if (res.error) setFeedback({ kind: 'warn', text: res.error })
    else if (res.status === 'pending_review' || desired === 'pending_review') {
      setFeedback({ kind: 'ok', text: 'Œuvre transmise à Web Label pour sa 1re validation unique !' })
    } else {
      setFeedback({ kind: 'ok', text: 'Œuvre publiée ! Vous pouvez désormais réviser vos prix à tout moment.' })
    }
  }

  const revisions = project.priceHistory ?? []

  return (
    <div style={{ paddingBottom: 80 }}>
      <StudioWorkHeader
        project={project}
        activeSection="pricing"
        onGoDashboard={onGoDashboard}
        onGoDetails={onGoDetails}
        onGoChapters={onGoChapters}
        onGoPricing={onGoPricing}
        onPublishProject={() => void handleQuickPublish()}
        onOpenWork={onOpenPublicWork}
        onOpenReader={onOpenReader}
      />

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="studio-narrow-stack">
            {feedback && (
              <div
                role="status"
                className={feedback.kind === 'warn' ? 'price-guard-error' : 'price-guard-ok'}
                style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 8, flex: '1 1 0', minWidth: 0 }}>
                  {feedback.kind === 'warn' ? (
                    <AlertTriangle size={17} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={17} aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ flexShrink: 0, minHeight: 28, padding: '0 8px' }}
                  aria-label="Fermer le message"
                  onClick={() => setFeedback(null)}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* CURRENT LIVE TARIFF SUMMARY */}
            <div className="studio-live-price-banner">
              <div>
                <span className="section-kicker">
                  {isPublished ? 'TARIF ACTUELLEMENT EN LIGNE' : 'TARIF ENREGISTRÉ SUR CE BROUILLON'}
                </span>
                <strong className="studio-live-price-value">
                  {formatPricingSummary(project.pricingModel, project.price, project.subscriptionCadence)}
                </strong>
              </div>
              <span className={`studio-status-pill ${isPublished ? 'is-published' : 'is-draft'}`}>
                {isPublished ? 'Modifiable à tout moment' : 'Prix libre · sans plafond'}
              </span>
            </div>

            {/* MAIN PRICING & POST-LAUNCH REVISION FORM */}
            <form className="studio-page-card tc-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
              <div className="studio-page-head">
                <h2>{isPublished ? 'Réviser le tarif après lancement' : 'Fixer librement votre tarification'}</h2>
                <p>
                  {isPublished
                    ? 'Augmentez votre tarif en cas d’inflation, lancez une baisse promotionnelle ou changez de modèle à tout moment : les modifications s’appliquent sans nouvelle modération.'
                    : 'Vous êtes libre de fixer le prix qui correspond à votre travail, sans aucun plafond imposé. Vous pourrez également le faire évoluer après lancement.'}
                </p>
              </div>

              <fieldset className="studio-fieldset">
                <legend>Modèle d’accès</legend>
                <div className="pricing-mode-grid">
                  <label className={`creation-mode-option ${model === 'free' ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="pricingModel"
                      value="free"
                      className="visually-hidden"
                      checked={model === 'free'}
                      onChange={() => handleSelectModel('free')}
                    />
                    <strong>Gratuit</strong>
                    <span>Accès libre à tous les chapitres publiés.</span>
                  </label>

                  <label className={`creation-mode-option ${model === 'purchase' ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="pricingModel"
                      value="purchase"
                      className="visually-hidden"
                      checked={model === 'purchase'}
                      onChange={() => handleSelectModel('purchase')}
                    />
                    <strong>Achat définitif</strong>
                    <span>Paiement unique · montant entièrement libre.</span>
                  </label>

                  <label className={`creation-mode-option ${model === 'subscription' ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="pricingModel"
                      value="subscription"
                      className="visually-hidden"
                      checked={model === 'subscription'}
                      onChange={() => handleSelectModel('subscription')}
                    />
                    <strong>Abonnement lecteur</strong>
                    <span>Tarif mensuel libre + rythme de chapitres.</span>
                  </label>
                </div>
              </fieldset>

              {model === 'purchase' && (
                <div className="tc-field">
                  <label htmlFor="pricing-amount">Prix d’achat définitif (€ · montant libre)</label>
                  <input
                    id="pricing-amount"
                    name="price"
                    type="number"
                    min={0.01}
                    step={0.01}
                    inputMode="decimal"
                    aria-invalid={!validation.valid}
                    value={priceText}
                    onChange={(e) => {
                      setPriceText(e.target.value)
                      setFeedback(null)
                    }}
                  />
                </div>
              )}

              {model === 'subscription' && (
                <div className="tc-form-row">
                  <div className="tc-field">
                    <label htmlFor="pricing-cadence">Rythme inclus pour l’abonné</label>
                    <select
                      id="pricing-cadence"
                      name="cadence"
                      value={cadence}
                      onChange={(e) => setCadence(e.target.value as SubscriptionCadence)}
                    >
                      {SUBSCRIPTION_CADENCE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="tc-field">
                    <label htmlFor="pricing-amount">Tarif mensuel (€ / mois · montant libre)</label>
                    <input
                      id="pricing-amount"
                      name="price"
                      type="number"
                      min={0.01}
                      step={0.01}
                      inputMode="decimal"
                      aria-invalid={!validation.valid}
                      value={priceText}
                      onChange={(e) => {
                        setPriceText(e.target.value)
                        setFeedback(null)
                      }}
                    />
                  </div>
                </div>
              )}

              {/* LIVE DELTA INDICATOR FOR POST-LAUNCH MODIFICATIONS */}
              {isPublished && hasChanges && validation.valid && (
                <div className="studio-price-delta-box">
                  <div className="studio-price-delta-head">
                    {priceDelta > 0 ? (
                      <span className="delta-pill delta-pill--up">
                        <TrendingUp size={14} aria-hidden="true" />
                        Hausse (+{formatWorkPrice(priceDelta)})
                      </span>
                    ) : priceDelta < 0 ? (
                      <span className="delta-pill delta-pill--down">
                        <TrendingDown size={14} aria-hidden="true" />
                        Baisse ({formatWorkPrice(Math.abs(priceDelta))})
                      </span>
                    ) : (
                      <span className="delta-pill">
                        <RefreshCw size={14} aria-hidden="true" />
                        Mise à jour du modèle
                      </span>
                    )}
                    <span className="studio-autosave">
                      Nouveau tarif : {formatPricingSummary(model, model === 'free' ? 0 : cleanPrice, cadence)}
                    </span>
                  </div>

                  <div className="tc-field">
                    <label htmlFor="pricing-reason">Motif de la révision (enregistré dans votre historique)</label>
                    <select
                      id="pricing-reason"
                      name="reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    >
                      {REVISION_REASONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isSubscriptionIncrease && (
                    <fieldset className="studio-fieldset">
                      <legend>Impact sur les abonnés déjà inscrits</legend>
                      <div className="studio-policy-radios">
                        <label
                          className={`creation-mode-option ${subscriberPolicy === 'notice-30d' ? 'is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="subscriberPolicy"
                            value="notice-30d"
                            className="visually-hidden"
                            checked={subscriberPolicy === 'notice-30d'}
                            onChange={() => setSubscriberPolicy('notice-30d')}
                          />
                          <strong>Préavis 30 jours puis renouvellement au nouveau tarif (Recommandé)</strong>
                          <span>
                            Les nouveaux lecteurs paient immédiatement le nouveau prix ; vos abonnés actuels sont
                            prévenus 30 jours à l’avance (ex. ajustement inflation).
                          </span>
                        </label>

                        <label
                          className={`creation-mode-option ${subscriberPolicy === 'grandfather-existing' ? 'is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="subscriberPolicy"
                            value="grandfather-existing"
                            className="visually-hidden"
                            checked={subscriberPolicy === 'grandfather-existing'}
                            onChange={() => setSubscriberPolicy('grandfather-existing')}
                          />
                          <strong>Maintenir l’ancien tarif pour les abonnés fidèles</strong>
                          <span>
                            Seuls les nouveaux abonnés paient le nouveau prix ; vos premiers soutiens conservent leur
                            tarif historique tant qu’ils restent abonnés.
                          </span>
                        </label>
                      </div>
                    </fieldset>
                  )}

                  {isPriceDrop && (
                    <p className="studio-policy-hint">
                      En cas de baisse de tarif (promotion ou ajustement), le nouveau prix s’applique immédiatement aux
                      nouveaux lecteurs et dès le prochain cycle aux abonnés actuels.
                    </p>
                  )}
                </div>
              )}

              {!validation.valid && (
                <div className="price-guard-error" role="alert">
                  <AlertTriangle size={17} aria-hidden="true" />
                  <span>{validation.reason}</span>
                </div>
              )}

              <div className="studio-pricing-submit-row">
                <span className="studio-autosave">
                  {model === 'subscription'
                    ? `Aperçu lecteur : ${formatWorkPrice(cleanPrice)} / mois (${getCadenceLabel(cadence)})`
                    : model === 'purchase'
                      ? `Aperçu lecteur : ${formatWorkPrice(cleanPrice)} en achat unique`
                      : 'Aperçu lecteur : Accès gratuit'}
                </span>
                <button type="submit" className="btn-primary" disabled={saving || (!hasChanges && isPublished)}>
                  {saving ? 'Application…' : isPublished ? 'Appliquer le nouveau tarif' : 'Enregistrer ce tarif'}
                </button>
              </div>
            </form>

            {/* POST-LAUNCH PRICE REVISION HISTORY */}
            <section className="studio-page-card" aria-label="Historique des révisions tarifaires">
              <div className="studio-page-head">
                <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <History size={18} aria-hidden="true" />
                  Historique des révisions tarifaires ({revisions.length})
                </h2>
                <p>
                  Chaque ajustement effectué après le lancement de votre œuvre (inflation, promotion, changement de
                  rythme) est tracé ici pour votre suivi.
                </p>
              </div>

              {revisions.length === 0 ? (
                <p className="studio-empty-inline">
                  Aucune révision post-lancement enregistrée pour le moment. Une fois votre œuvre publiée, tout
                  changement de prix apparaîtra ici avec sa date et la règle appliquée aux abonnés.
                </p>
              ) : (
                <div className="studio-revision-list">
                  {revisions.map((rev) => (
                    <div key={rev.id} className="studio-revision-item">
                      <div className="studio-revision-top">
                        <strong>
                          {formatPricingSummary(rev.previousModel, rev.previousPrice, rev.previousCadence)} →{' '}
                          {formatPricingSummary(rev.nextModel, rev.nextPrice, rev.nextCadence)}
                        </strong>
                        <span className="studio-autosave">{formatRevisionDate(rev.changedAt)}</span>
                      </div>
                      <p className="studio-revision-reason">{rev.reason}</p>
                      {rev.subscriberPolicy && (
                        <span className="studio-revision-policy">
                          {getSubscriberPolicyLabel(rev.subscriberPolicy)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </section>
    </div>
  )
}
