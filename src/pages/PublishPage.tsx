import { CheckCircle2, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { COVER_PRESETS, type Work } from '../data/demoWorks'
import { countryLabels, formatLabels, genreLabels, uiCopy, type Language } from '../data/i18n'

type PublishPageProps = {
  language: Language
  onCreateDraft: (work: Work) => void
  onOpenWork: (work: Work) => void
}

export function PublishPage({ language, onCreateDraft, onOpenWork }: PublishPageProps) {
  const t = uiCopy[language]

  // Interactive creator revenue estimator (illustrative 75% share)
  const [simPrice, setSimPrice] = useState(1500)
  const [simReaders, setSimReaders] = useState(250)
  const netEstimated = Math.round(simPrice * simReaders * 0.75)

  // Local N1 Prototype submission form
  const [title, setTitle] = useState('')
  const [creator, setCreator] = useState('')
  const [format, setFormat] = useState('Manga')
  const [genre, setGenre] = useState('Action')
  const [country, setCountry] = useState('Bénin')
  const [price, setPrice] = useState('1500')
  const [presetId, setPresetId] = useState(COVER_PRESETS[0].id)
  const [summary, setSummary] = useState('')
  const [createdDraft, setCreatedDraft] = useState<Work | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || !creator.trim()) return

    const preset = COVER_PRESETS.find((p) => p.id === presetId) ?? COVER_PRESETS[0]
    const parsedPrice = Math.max(0, Math.min(50000, Number(price) || 1500))

    const newWork: Work = {
      id: `demo-draft-${Date.now()}`,
      title: title.trim(),
      creator: creator.trim(),
      country,
      genre,
      format,
      language: language === 'fr' ? 'Français' : 'English',
      price: parsedPrice,
      chapters: 3,
      pages: 28,
      description: summary.trim() || (language === 'fr' ? 'Une nouvelle histoire originale créée sur Tchitchavi.' : 'A new original story created on Tchitchavi.'),
      longDescription: summary.trim() || (language === 'fr' ? 'Brouillon de démonstration N1 publié localement pour tester la vitrine créateur.' : 'Local N1 demo draft published to preview the creator storefront.'),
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
      <section className="page-hero-compact">
        <div className="tc-container">
          <span className="section-kicker">{t.publishPageKicker}</span>
          <h1>{t.publishPageTitle}</h1>
          <p>{t.publishPageSub}</p>
        </div>
      </section>

      <section className="tc-section">
        <div className="tc-container">
          <div className="publish-grid">
            {/* LEFT: Revenue simulator + 3 clear steps */}
            <div style={{ display: 'grid', gap: 20 }}>
              <div className="panel-card">
                <span className="section-kicker">FCFA · MOBILE MONEY</span>
                <h2>{t.publishSimTitle}</h2>
                <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14 }}>{t.publishSimSub}</p>

                <div className="tc-field">
                  <label htmlFor="sim-price">
                    {t.publishSimPrice}
                    {language === 'fr' ? ' : ' : ': '}
                    <strong>{simPrice.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')} F CFA</strong>
                  </label>
                  <input
                    id="sim-price"
                    className="tc-range"
                    type="range"
                    min={500}
                    max={5000}
                    step={250}
                    value={simPrice}
                    onChange={(e) => setSimPrice(Number(e.target.value))}
                  />
                </div>

                <div className="tc-field">
                  <label htmlFor="sim-readers">
                    {t.publishSimSales}
                    {language === 'fr' ? ' : ' : ': '}
                    <strong>{simReaders.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')}</strong>
                  </label>
                  <input
                    id="sim-readers"
                    className="tc-range"
                    type="range"
                    min={20}
                    max={2000}
                    step={10}
                    value={simReaders}
                    onChange={(e) => setSimReaders(Number(e.target.value))}
                  />
                </div>

                <div
                  style={{
                    padding: 18,
                    borderRadius: 10,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-soft)', marginBottom: 4 }}>
                    {t.publishSimResult}
                  </span>
                  <span className="sim-big-number">
                    {netEstimated.toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')} F CFA
                  </span>
                </div>
              </div>

              <div className="panel-card">
                <article style={{ display: 'grid', gap: 6 }}>
                  <span className="publish-step-num">01 · {t.publishStep1Title}</span>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14 }}>{t.publishStep1Body}</p>
                </article>
                <article style={{ display: 'grid', gap: 6 }}>
                  <span className="publish-step-num">02 · {t.publishStep2Title}</span>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14 }}>{t.publishStep2Body}</p>
                </article>
                <article style={{ display: 'grid', gap: 6 }}>
                  <span className="publish-step-num">03 · {t.publishStep3Title}</span>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14 }}>{t.publishStep3Body}</p>
                </article>
              </div>
            </div>

            {/* RIGHT: N1 Prototype submission form */}
            <div className="panel-card">
              <span className="demo-stamp" style={{ width: 'fit-content' }}>
                PROTOTYPE N1
              </span>
              <h2>{t.publishFormTitle}</h2>
              <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 14 }}>{t.publishFormSub}</p>

              {createdDraft && (
                <div className="tc-dialog-notice" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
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
                      placeholder={language === 'fr' ? 'Ex. Les Flammes de Cotonou' : 'e.g. Flames of Cotonou'}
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
                      {(['Manga', 'Webtoon', 'BD', 'Comics'] as const).map((item) => (
                        <option key={item} value={item}>
                          {formatLabels[language][item] ?? item}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="tc-field">
                    <label htmlFor="pub-genre">{t.publishFieldGenre}</label>
                    <select id="pub-genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
                      {(['Action', 'Science-fiction', 'Fantasy', 'Aventure', 'Humour', 'Romance', 'Mythes & contes'] as const).map((item) => (
                        <option key={item} value={item}>
                          {genreLabels[language][item] ?? item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="tc-form-row">
                  <div className="tc-field">
                    <label htmlFor="pub-country">{t.publishFieldCountry}</label>
                    <select id="pub-country" value={country} onChange={(e) => setCountry(e.target.value)}>
                      {(['Bénin', 'Sénégal', 'Côte d’Ivoire', 'Ghana', 'Nigeria', 'Burkina Faso', 'Mali', 'Niger'] as const).map((item) => (
                        <option key={item} value={item}>
                          {countryLabels[language][item] ?? item}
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
                      max={25000}
                      step={100}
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
                        {language === 'fr' ? preset.labelFr : preset.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tc-field">
                  <label htmlFor="pub-summary">{t.publishFieldSummary}</label>
                  <textarea
                    id="pub-summary"
                    maxLength={240}
                    placeholder={
                      language === 'fr'
                        ? 'En deux phrases, qu’est-ce qui rend votre histoire impossible à lâcher ?'
                        : 'In two sentences, what makes your story impossible to put down?'
                    }
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn-primary">
                  <Sparkles size={17} aria-hidden="true" />
                  {t.publishSubmitBtn}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
