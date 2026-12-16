import { Search, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Work } from '../data/demoWorks'
import { formatLabels, genreLabels, uiCopy, type Language } from '../data/i18n'

type DiscoverPageProps = {
  works: Work[]
  language: Language
  unlockedIds: string[]
  initialFormat?: string
  onOpenWork: (work: Work) => void
}

const FORMAT_OPTIONS = ['all', 'Scans', 'Manhua', 'Comics', 'One-Shot']

type PriceFilter = 'all' | 'free' | 'paid-asc' | 'paid-desc'
type SortMode = 'popular' | 'newest' | 'alpha'

export function DiscoverPage({
  works,
  language,
  unlockedIds,
  initialFormat = 'all',
  onOpenWork,
}: DiscoverPageProps) {
  const t = uiCopy[language]
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [format, setFormat] = useState(initialFormat)
  const [genre, setGenre] = useState('all')
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all')
  const [sortBy, setSortBy] = useState<SortMode>('popular')

  const genres = useMemo(() => [...new Set(works.map((w) => w.genre))], [works])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = works.filter((w) => {
      if (format !== 'all' && w.format !== format) return false
      if (genre !== 'all' && w.genre !== genre) return false
      if (priceFilter === 'free' && w.price > 0) return false
      if ((priceFilter === 'paid-asc' || priceFilter === 'paid-desc') && w.price <= 0) return false
      if (q) {
        const hay = `${w.title} ${w.creator} ${w.genre} ${w.format} ${w.description} ${w.descriptionEn ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const byTitle = (a: Work, b: Work) => a.title.localeCompare(b.title, language, { sensitivity: 'base' })

    // Price filter explicitly owns price ordering (with alphabetical tie-break on equal prices!)
    if (priceFilter === 'paid-asc') {
      return [...list].sort((a, b) => (a.price !== b.price ? a.price - b.price : byTitle(a, b)))
    }
    if (priceFilter === 'paid-desc') {
      return [...list].sort((a, b) => (a.price !== b.price ? b.price - a.price : byTitle(a, b)))
    }
    if (priceFilter === 'free' && sortBy === 'alpha') {
      return [...list].sort(byTitle)
    }

    if (sortBy === 'alpha') return [...list].sort(byTitle)
    if (sortBy === 'newest') return [...list].reverse()
    return [...list].sort((a, b) => (a.popularityRank ?? 99) - (b.popularityRank ?? 99))
  }, [works, query, format, genre, priceFilter, sortBy, language])

  const hasActiveFilters =
    query.trim() !== '' || format !== 'all' || genre !== 'all' || priceFilter !== 'all'

  const resetAll = () => {
    setQuery('')
    setFormat('all')
    setGenre('all')
    setPriceFilter('all')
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

          <div className="filter-select-row filter-select-row--3">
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
                aria-label={t.allPrices}
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
              >
                <option value="all">{t.allPrices}</option>
                <option value="free">{t.priceFree}</option>
                <option value="paid-asc">{t.pricePaidAsc}</option>
                <option value="paid-desc">{t.pricePaidDesc}</option>
              </select>
            </div>

            <div className="select-wrap">
              <select
                aria-label={t.sortPopular}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
              >
                <option value="popular">{t.sortPopular}</option>
                <option value="newest">{t.sortNewest}</option>
                <option value="alpha">{t.sortAlpha}</option>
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
                eager={index < 12}
                onOpen={onOpenWork}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
