import { BookOpen, CheckCircle2, Globe2, ShieldCheck, Sparkles } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { COVER_PRESETS, type CreationMode, type Work } from '../data/demoWorks'
import { GENRES, uiCopy } from '../data/i18n'

type PublishPageProps = {
  onCreateDraft: (work: Work) => void
  onOpenWork: (work: Work) => void
}

export function PublishPage({ onCreateDraft, onOpenWork }: PublishPageProps) {
  const t = uiCopy

  const [title, setTitle] = useState('')
  const [creator, setCreator] = useState('')
  const [genre, setGenre] = useState<string>('Action')
  const [price, setPrice] = useState('2.99')
  const [presetId, setPresetId] = useState(COVER_PRESETS[0].id)
  const [creationMode, setCreationMode] = useState<CreationMode>('original')
  const [summary, setSummary] = useState('')
  const [createdDraft, setCreatedDraft] = useState<Work | null>(null)
  const successRef = useRef<HTMLDivElement>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || !creator.trim()) return

    const preset = COVER_PRESETS.find((p) => p.id === presetId) ?? COVER_PRESETS[0]
    const parsedPrice = Math.max(0, Math.min(99, Number(price.replace(',', '.')) || 0))

    const newWork: Work = {
      id: `demo-draft-${Date.now()}`,
      title: title.trim(),
      creator: creator.trim(),
      country: '',
      genre,
      format: 'Série',
      language: 'Français',
      price: Math.round(parsedPrice * 100) / 100,
      chapters: 3,
      pages: 32,
      description: summary.trim() || 'Une nouvelle œuvre proposée sur Afrocomics.',
      longDescription: summary.trim() || 'Œuvre de démonstration soumise localement dans le prototype N1.',
      art: 'coral',
      mark: '✦',
      coverImage: preset.src,
      accentHex: preset.accent,
      status: 'new',
      is_demo: true,
      popularityRank: 0,
      featured: true,
      reader_effect: 'fade',
      creationMode,
      verifiedByWebLabel: true,
    }

    onCreateDraft(newWork)
    setCreatedDraft(newWork)
    setTitle('')
    setSummary('')
    window.requestAnimationFrame(() => {
      successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <span className="section-kicker">{t.publishPageKicker}</span>
          <h1>{t.publishPageTitle}</h1>
          <p>{t.publishPageSub}</p>
        </div>
      </section>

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
                <BookOpen size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk2Title}</h3>
              <p>{t.publishPerk2Body}</p>
            </article>

            <article className="bento-perk-card">
              <span className="bento-perk-icon">
                <Globe2 size={20} aria-hidden="true" />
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

      <section className="tc-section" style={{ paddingTop: 20 }}>
        <div className="tc-container">
          <div className="panel-card publish-form-centered">
            <span className="section-kicker">{t.publishFormKicker}</span>
            <h2>{t.publishFormTitle}</h2>
            <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 15 }}>{t.publishFormSub}</p>

            <form className="tc-form" onSubmit={handleSubmit}>
              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="pub-title">{t.publishFieldTitle}</label>
                  <input
                    id="pub-title"
                    required
                    maxLength={70}
                    placeholder="Ex. L’Éclipse d’obsidienne"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="tc-field">
                  <label htmlFor="pub-creator">{t.publishFieldCreator}</label>
                  <input
                    id="pub-creator"
                    required
                    maxLength={50}
                    placeholder="Ex. Studio Kora"
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                  />
                </div>
              </div>

              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="pub-genre">{t.publishFieldGenre}</label>
                  <select id="pub-genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
                    {GENRES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="tc-field">
                  <label htmlFor="pub-price">{t.publishFieldPrice}</label>
                  <input
                    id="pub-price"
                    type="number"
                    min={0}
                    max={99}
                    step={0.01}
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
              </div>

              <div className="tc-field">
                <label htmlFor="pub-cover">{t.publishFieldCover}</label>
                <select id="pub-cover" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
                  {COVER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.labelFr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tc-field">
                <label>{t.publishFieldCreationMode}</label>
                <div className="creation-mode-grid" role="radiogroup" aria-label={t.publishFieldCreationMode}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={creationMode === 'original'}
                    className={`creation-mode-option ${creationMode === 'original' ? 'is-selected' : ''}`}
                    onClick={() => setCreationMode('original')}
                  >
                    <strong>{t.publishModeOriginalTitle}</strong>
                    <span>{t.publishModeOriginalDesc}</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={creationMode === 'ai-assisted'}
                    className={`creation-mode-option ${creationMode === 'ai-assisted' ? 'is-selected' : ''}`}
                    onClick={() => setCreationMode('ai-assisted')}
                  >
                    <strong>{t.publishModeAiTitle}</strong>
                    <span>{t.publishModeAiDesc}</span>
                  </button>
                </div>
              </div>

              <div className="tc-field">
                <label htmlFor="pub-summary">{t.publishFieldSummary}</label>
                <textarea
                  id="pub-summary"
                  maxLength={240}
                  placeholder="Présentez votre univers en deux phrases."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              <div className="weblabel-review-box">
                <ShieldCheck size={18} aria-hidden="true" />
                <span>{t.publishWebLabelNotice}</span>
              </div>

              <button type="submit" className="btn-primary" style={{ justifySelf: 'start' }}>
                <Sparkles size={17} aria-hidden="true" />
                {t.publishSubmitBtn}
              </button>

              {createdDraft && (
                <div
                  ref={successRef}
                  role="status"
                  className="tc-dialog-notice"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}
                >
                  <span>
                    <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
                    {t.publishSuccessMsg}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                    onClick={() => onOpenWork(createdDraft)}
                  >
                    {t.heroViewWork}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
