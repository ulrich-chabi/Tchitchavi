import type { Currency } from './i18n'

export const DEFAULT_COVER_SRC = '/default-cover.svg'

export type Creator = {
  id: string
  name: string
  city: string
  country: string
  bio: string
  avatarArt: string
  accentHex: string
  metaPixelId?: string
  tiktokPixelId?: string
}

export type ReaderPlate = {
  pageNumber: number
  imageSrc: string
}

export type CustomChapterData = {
  id: string
  chapterNumber: number
  title: string
  summary?: string
  isFree: boolean
  priceAmount: number // whole XOF or minor cents for EUR/USD
  priceCurrency: Currency
  freePreviewPages: number // 0 or 2
  plateCount?: number
  plates: string[]
}

export type Work = {
  id: string
  slug?: string
  creatorId?: string
  title: string
  creator: string
  country: string
  genre: string
  format: string
  language: string
  price: number // minimum paid chapter price converted to XOF for sorting/filtering (0 if all free)
  startingPriceAmount?: number
  startingPriceCurrency?: Currency
  hasMultiplePrices?: boolean
  pricingModel?: 'free' | 'purchase'
  chapters: number
  pages: number
  description: string
  longDescription: string
  art: 'coral' | 'indigo' | 'emerald' | 'gold' | 'violet' | 'crimson'
  mark: string
  coverImage: string
  accentHex?: string
  status?: 'ongoing' | 'complete' | 'new'
  popularityRank?: number
  featured?: boolean
  reader_effect?: 'fade' | 'rise' | 'zoom'
  bundleEnabled?: boolean
  bundlePriceAmount?: number
  bundlePriceCurrency?: Currency
  metaPixelId?: string
  tiktokPixelId?: string
  customChapters?: CustomChapterData[]
}

export function getReaderPlatesForWork(work: Work, chapterIndex = 0): ReaderPlate[] {
  const customChapter = work.customChapters?.[chapterIndex] ?? work.customChapters?.[0]
  if (customChapter && customChapter.plates.length > 0) {
    return customChapter.plates.map((src, idx) => ({
      pageNumber: idx + 1,
      imageSrc: src,
    }))
  }
  return []
}
