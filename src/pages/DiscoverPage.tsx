import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Work } from '../data/demoWorks'
import { countryLabels, formatLabels, genreLabels, uiCopy, type Language } from '../data/i18n'

type DiscoverPageProps = {
  works: Work[]
  language: Language
  unlockedIds: string[]
  initialFormat?: string
  autoFocusSearch?: boolean
  onOpenWork: (work: Work) => void
}

const FORMAT_OPTIONS = ['all', 'Manga', 'Webtoon', 'BD', 'Comics']

export function DiscoverPage({
  works,
  language,
  unlockedIds,
  initialFormat = 'all',
  autoFocusSearch = false,
  onOpenWork,
}: DiscoverPageProps) {
  const t = uiCopy[language]
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [format, setFormat] = useState(initialFormat)
  const [genre, setGenre] = useState('all')
  const [country, setCountry] = useState('all')
  const [priceBand, setPriceBand] = useState('all')
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price-asc' | 'price-desc'>('popular')

  useEffect(() => {
    if (autoFocusSearch) {
      searchInputRef.current?.focus()
    }
  }, [autoFocusSearch])

  const genres = useMemo(() => [...new Set(works.map((w) => w.genre))], [works])
  const countries = useMemo(() => [...new Set(works.map((w) => w.country))], [works])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = works.filter((w) => {
      if (format !== 'all' && w.format !== format) return false
      if (genre !== 'all' && w.genre !== genre) return false
      if (country !== 'all' && w.country !== country) return false
      if (priceBand === 'free' && w.price > 0) return false
      if (priceBand === 'under-1500' && w.price >= 1500) return false
      if (priceBand === '1500-2000' && (w.price < 1500 || w.price > 2000)) return false
      if (priceBand === 'over-2000' && w.price <= 2000) return false
      if (q) {
        const hay = `${w.title} ${w.creator} ${w.genre} ${w.format} ${w.country} ${w.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'newest') return [...list].reverse()
    return [...list].sort((a, b) => (a.popularityRank ?? 99) - (b.popularityRank ?? 99))
  }, [works, query, format, genre, country, priceBand, sortBy])

  const hasActiveFilters =
    query.trim() !== '' || format !== 'all' || genre !== 'all' || country !== 'all' || priceBand !== 'all'

  const resetAll = () => {
    setQuery('')
    setFormat('all')
    setGenre('all')
    setCountry('all')
    setPriceBand('all')
    setSortBy('popular')
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <span className="section-kicker">{t.discoverKicker}</span>
          <h1>{t.discoverTitle}</h1>
          <p>{t.discoverSub}</p>
        </div>
      </section>

      <div className="tc-container">
        <div className="discover-controls">
          <div className="discover-top-row">
            <label className="search-box" aria-label={t.searchPlaceholder}>
              <Search size={18} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                placeholder={t.searchPlaceholder}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label={t.clearFilters}
                  onClick={() => setQuery('')}
                  style={{ border: 0, background: 'transparent', padding: 4, display: 'grid', placeItems: 'center' }}
                >
                  <X size={16} />
                </button>
              )}
            </label>

            <div className="format-chips" role="group" aria-label={t.allFormats}>
              {FORMAT_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip-btn ${format === item ? 'is-active' : ''}`}
                  aria-pressed={format === item}
                  onClick={() => setFormat(item)}
                >
                  {item === 'all' ? t.allFormats : formatLabels[language][item] ?? item}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-select-row">
            <div className="select-wrap">
              <select
                id="genre-filter"
                aria-label={t.allGenres}
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
              >
                <option value="all">{t.allGenres}</option>
                {genres.map((item) => (
                  <option key={item} value={item}>
                    {genreLabels[language][item] ?? item}
                  </option>
                ))}
              </select>
            </div>

            <div className="select-wrap">
              <select
                aria-label={t.allCountries}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                <option value="all">{t.allCountries}</option>
                {countries.map((item) => (
                  <option key={item} value={item}>
                    {countryLabels[language][item] ?? item}
                  </option>
                ))}
              </select>
            </div>

            <div className="select-wrap">
              <select
                aria-label={t.allPrices}
                value={priceBand}
                onChange={(e) => setPriceBand(e.target.value)}
              >
                <option value="all">{t.allPrices}</option>
                <option value="free">{t.priceFree}</option>
                <option value="under-1500">{t.priceUnder1500}</option>
                <option value="1500-2000">{t.price1500to2000}</option>
                <option value="over-2000">{t.priceOver2000}</option>
              </select>
            </div>

            <div className="select-wrap">
              <select
                aria-label={t.sortPopular}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              >
                <option value="popular">{t.sortPopular}</option>
                <option value="newest">{t.sortNewest}</option>
                <option value="price-asc">{t.sortPriceAsc}</option>
                <option value="price-desc">{t.sortPriceDesc}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="results-bar">
          <span>
            <strong>{filtered.length}</strong>{' '}
            {filtered.length === 1 ? t.resultsCountSingular : t.resultsCountPlural}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn-ghost" style={{ minHeight: 36, padding: '0 14px' }} onClick={resetAll}>
              {t.clearFilters}
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-card">
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyBody}</p>
            <button type="button" className="btn-primary" onClick={resetAll}>
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="work-grid">
            {filtered.map((work, index) => (
              <WorkCard
                key={work.id}
                work={work}
                language={language}
                unlocked={unlockedIds.includes(work.id)}
                priority={index < 2}
                eager={index < 10}
                onOpen={onOpenWork}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
