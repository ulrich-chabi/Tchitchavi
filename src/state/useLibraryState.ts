import { useCallback, useEffect, useState } from 'react'
import type { Work } from '../data/demoWorks'

export type ReadingProgressEntry = {
  chapter: number
  page: number
  totalPages: number
  updatedAt: number
}

export type ReaderPrefs = {
  mode: 'webtoon' | 'page'
  textScale: 1 | 1.15 | 1.3
  dataSaver: boolean
  effectsEnabled: boolean
}

type PersistedLibrary = {
  favoriteIds: string[]
  unlockedIds: string[]
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  readerPrefs: ReaderPrefs
  draftWorks: Work[]
}

const STORAGE_KEY = 'tchitchavi:n1:library:v2'

const defaultState: PersistedLibrary = {
  favoriteIds: ['demo-work-01', 'demo-work-03'],
  unlockedIds: [],
  followedCreators: ['Nafi Sarr', 'Amara Diop'],
  progressByWork: {},
  readerPrefs: {
    mode: 'webtoon',
    textScale: 1,
    dataSaver: false,
    effectsEnabled: true,
  },
  draftWorks: [],
}

function loadState(): PersistedLibrary {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<PersistedLibrary>
    return {
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : defaultState.favoriteIds,
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      followedCreators: Array.isArray(parsed.followedCreators) ? parsed.followedCreators : defaultState.followedCreators,
      progressByWork: parsed.progressByWork && typeof parsed.progressByWork === 'object' ? parsed.progressByWork : {},
      readerPrefs: { ...defaultState.readerPrefs, ...(parsed.readerPrefs ?? {}) },
      draftWorks: Array.isArray(parsed.draftWorks) ? parsed.draftWorks : [],
    }
  } catch {
    return defaultState
  }
}

export function useLibraryState() {
  const [state, setState] = useState<PersistedLibrary>(() => loadState())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in private browsing.
    }
  }, [state])

  const toggleFavorite = useCallback((workId: string) => {
    setState((prev) => ({
      ...prev,
      favoriteIds: prev.favoriteIds.includes(workId)
        ? prev.favoriteIds.filter((id) => id !== workId)
        : [workId, ...prev.favoriteIds],
    }))
  }, [])

  const unlockWork = useCallback((workId: string) => {
    setState((prev) => ({
      ...prev,
      unlockedIds: prev.unlockedIds.includes(workId) ? prev.unlockedIds : [workId, ...prev.unlockedIds],
    }))
  }, [])

  const toggleFollowCreator = useCallback((creatorName: string) => {
    setState((prev) => ({
      ...prev,
      followedCreators: prev.followedCreators.includes(creatorName)
        ? prev.followedCreators.filter((name) => name !== creatorName)
        : [creatorName, ...prev.followedCreators],
    }))
  }, [])

  const saveProgress = useCallback((workId: string, chapter: number, page: number, totalPages: number) => {
    setState((prev) => {
      const existing = prev.progressByWork[workId]
      if (existing && existing.chapter === chapter && existing.page === page && existing.totalPages === totalPages) {
        return prev
      }
      return {
        ...prev,
        progressByWork: {
          ...prev.progressByWork,
          [workId]: { chapter, page, totalPages, updatedAt: Date.now() },
        },
      }
    })
  }, [])

  const updateReaderPrefs = useCallback((patch: Partial<ReaderPrefs>) => {
    setState((prev) => ({
      ...prev,
      readerPrefs: { ...prev.readerPrefs, ...patch },
    }))
  }, [])

  const addDraftWork = useCallback((draft: Work) => {
    setState((prev) => ({
      ...prev,
      draftWorks: [draft, ...prev.draftWorks],
    }))
  }, [])

  return {
    ...state,
    toggleFavorite,
    unlockWork,
    toggleFollowCreator,
    saveProgress,
    updateReaderPrefs,
    addDraftWork,
  }
}
