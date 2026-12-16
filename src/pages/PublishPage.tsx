import { BookOpen, CheckCircle2, Globe2, Layers, ShieldCheck, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { COVER_PRESETS, type Work } from '../data/demoWorks'
import { formatLabels, genreLabels, uiCopy, type Language } from '../data/i18n'

type PublishPageProps = {
  language: Language
  onCreateDraft: (work: Work) => void
  onOpenWork: (work: Work) => void
}

export function PublishPage({ language, onCreateDraft, onOpenWork }: PublishPageProps) {
  const t = uiCopy[language]

  const [title, setTitle] = useState('')
  const [creator, setCreator] = useState('')
  const [format, setFormat] = useState('Scans')
  const [genre, setGenre] = useState('Action')
  const [price, setPrice] = useState('2.99')
  const [presetId, setPresetId] = useState(COVER_PRESETS[0].id)
  const [summary, setSummary] = useState('')
  const [createdDraft, setCreatedDraft] = useState<Work | null>(null)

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
      format,
      language: language === 'fr' ? 'Français' : 'English',
      price: Math.round(parsedPrice * 100) / 100,
      chapters: format === 'One-Shot' ? 1 : 3,
      pages: 32,
      description:
        summary.trim() ||
        (language === 'fr' ? 'Une nouvelle série originale proposée sur Tchitchavi.' : 'A new original title submitted on Tchitchavi.'),
      longDescription:
        summary.trim() ||
        (language === 'fr' ? 'Série de démonstration publiée localement dans le prototype N1.' : 'Demo title published locally in the N1 prototype.'),
      art: 'coral',
      mark: '✦',
      coverImage: preset.src,
      accentHex: preset.accent,
      status: 'new',
      is_demo: true,
      popularityRank: 0,
      featured: true,
      reader_effect: 'fade',
    }

    onCreateDraft(newWork)
    setCreatedDraft(newWork)
    setTitle('')
    setSummary('')
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      {/* Clean Modern Creator Hero */}
      <section className="page-hero-compact">
        <div className="tc-container">
          <span className="section-kicker">{t.publishPageKicker}</span>
          <h1>{t.publishPageTitle}</h1>
          <p>{t.publishPageSub}</p>
        </div>
      </section>

      {/* 4-Card Bento Creator Benefits (Modern 2026 Creator Hub Pattern) */}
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
                <Layers size={20} aria-hidden="true" />
              </span>
              <h3>{t.publishPerk4Title}</h3>
              <p>{t.publishPerk4Body}</p>
            </article>
          </div>
        </div>
      </section>

      {/* Centered Clean Submission Form — no awkward side-by-side revenue gadget */}
      <section className="tc-section" style={{ paddingTop: 20 }}>
        <div className="tc-container">
          <div className="panel-card publish-form-centered">
            <span className="section-kicker">{t.publishFormKicker}</span>
            <h2>{t.publishFormTitle}</h2>
            <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 15 }}>{t.publishFormSub}</p>

            {createdDraft && (
              <div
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
                  style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }}
                  onClick={() => onOpenWork(createdDraft)}
                >
                  {t.heroViewWork}
                </button>
              </div>
            )}

            <form className="tc-form" onSubmit={handleSubmit}>
              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="pub-title">{t.publishFieldTitle}</label>
                  <input
                    id="pub-title"
                    required
                    maxLength={70}
                    placeholder={language === 'fr' ? 'Ex. L’Éclipse d’obsidienne' : 'e.g. Obsidian Eclipse'}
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
                    placeholder={language === 'fr' ? 'Ex. Studio Kora' : 'e.g. Studio Kora'}
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                  />
                </div>
              </div>

              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="pub-format">{t.publishFieldFormat}</label>
                  <select id="pub-format" value={format} onChange={(e) => setFormat(e.target.value)}>
                    {(['Scans', 'Manhua', 'Comics', 'One-Shot'] as const).map((item) => (
                      <option key={item} value={item}>
                        {formatLabels[language][item] ?? item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="tc-field">
                  <label htmlFor="pub-genre">{t.publishFieldGenre}</label>
                  <select id="pub-genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
                    {(['Action', 'Science-fiction', 'Fantasy', 'Aventure', 'Humour', 'Romance'] as const).map((item) => (
                      <option key={item} value={item}>
                        {genreLabels[language][item] ?? item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tc-form-row">
                <div className="tc-field">
                  <label htmlFor="pub-price">{t.publishFieldPrice}</label>
                  <input
                    id="pub-price"
                    type="number"
                    min={0}
                    max={99}
                    step={0.5}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
                <div className="tc-field">
                  <label htmlFor="pub-cover">{t.publishFieldCover}</label>
                  <select id="pub-cover" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
                    {COVER_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {language === 'fr' ? preset.labelFr : preset.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tc-field">
                <label htmlFor="pub-summary">{t.publishFieldSummary}</label>
                <textarea
                  id="pub-summary"
                  maxLength={240}
                  placeholder={
                    language === 'fr'
                      ? 'Présentez votre univers en deux phrases.'
                      : 'Introduce your story in two sentences.'
                  }
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ justifySelf: 'start' }}>
                <Sparkles size={17} aria-hidden="true" />
                {t.publishSubmitBtn}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
