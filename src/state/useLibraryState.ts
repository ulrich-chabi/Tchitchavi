import { useCallback, useMemo, useState } from 'react'
import { COVER_PRESETS, type PricingModel, type SubscriptionCadence, type Work } from '../data/demoWorks'
import {
  DEFAULT_STUDIO_PROJECTS,
  studioProjectToWork,
  type PriceRevision,
  type StudioChapter,
  type StudioPlate,
  type StudioProject,
  type SubscriberPricePolicy,
} from '../data/studioTypes'

export type ReadingProgressEntry = {
  chapter: number
  page: number
  totalPages: number
  updatedAt: number
}

export type ReaderPrefs = {
  mode: 'scroll' | 'page'
}

type PersistedLibrary = {
  favoriteIds: string[]
  unlockedIds: string[]
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  readerPrefs: ReaderPrefs
  studioProjects: StudioProject[]
}

const STORAGE_KEY = 'afrocomics:n1:library:v3'
const LEGACY_KEYS = ['afrocomics:n1:library:v2', 'afrocomics:n1:library:v1', 'tchitchavi:n1:library:v3']

const defaultState: PersistedLibrary = {
  favoriteIds: ['demo-work-01', 'demo-work-03'],
  unlockedIds: [],
  followedCreators: ['Nafi Sarr', 'Amara Diop'],
  progressByWork: {},
  readerPrefs: {
    mode: 'scroll',
  },
  studioProjects: DEFAULT_STUDIO_PROJECTS,
}

function loadState(): PersistedLibrary {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      for (const key of LEGACY_KEYS) {
        raw = window.localStorage.getItem(key)
        if (raw) break
      }
    }
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<PersistedLibrary>
    const mode = parsed.readerPrefs?.mode === 'page' ? 'page' : 'scroll'
    const studioProjects =
      Array.isArray(parsed.studioProjects) && parsed.studioProjects.length > 0
        ? parsed.studioProjects.map((proj) => ({
            ...proj,
            pricingModel: proj.pricingModel ?? (proj.price <= 0 ? 'free' : 'purchase'),
            subscriptionCadence: proj.subscriptionCadence ?? 'daily-1',
            subscriberPricePolicy: proj.subscriberPricePolicy ?? 'notice-30d',
            priceHistory: Array.isArray(proj.priceHistory) ? proj.priceHistory : [],
          }))
        : DEFAULT_STUDIO_PROJECTS
    return {
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : defaultState.favoriteIds,
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      followedCreators: Array.isArray(parsed.followedCreators) ? parsed.followedCreators : defaultState.followedCreators,
      progressByWork: parsed.progressByWork && typeof parsed.progressByWork === 'object' ? parsed.progressByWork : {},
      readerPrefs: { mode },
      studioProjects,
    }
  } catch {
    return defaultState
  }
}

export function useLibraryState() {
  const [state, setState] = useState<PersistedLibrary>(() => loadState())
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  const commitState = useCallback((updater: (prev: PersistedLibrary) => PersistedLibrary) => {
    setState((prev) => {
      const next = updater(prev)
      if (next === prev) return prev
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setStorageWarning(null)
      } catch {
        setStorageWarning(
          'Espace de sauvegarde local presque plein : vos images volumineuses restent actives pour cette session (stockage cloud en N2).',
        )
      }
      return next
    })
  }, [])

  const publishedStudioWorks: Work[] = useMemo(
    () => state.studioProjects.filter((p) => p.status === 'published').map(studioProjectToWork),
    [state.studioProjects],
  )

  const toggleFavorite = useCallback((workId: string) => {
    commitState((prev) => ({
      ...prev,
      favoriteIds: prev.favoriteIds.includes(workId)
        ? prev.favoriteIds.filter((id) => id !== workId)
        : [workId, ...prev.favoriteIds],
    }))
  }, [commitState])

  const unlockWork = useCallback((workId: string) => {
    commitState((prev) => ({
      ...prev,
      unlockedIds: prev.unlockedIds.includes(workId) ? prev.unlockedIds : [workId, ...prev.unlockedIds],
    }))
  }, [commitState])

  const toggleFollowCreator = useCallback((creatorName: string) => {
    commitState((prev) => ({
      ...prev,
      followedCreators: prev.followedCreators.includes(creatorName)
        ? prev.followedCreators.filter((name) => name !== creatorName)
        : [creatorName, ...prev.followedCreators],
    }))
  }, [commitState])

  const saveProgress = useCallback((workId: string, chapter: number, page: number, totalPages: number) => {
    commitState((prev) => {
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
  }, [commitState])

  const updateReaderPrefs = useCallback((patch: Partial<ReaderPrefs>) => {
    commitState((prev) => ({
      ...prev,
      readerPrefs: { ...prev.readerPrefs, ...patch },
    }))
  }, [commitState])

  const createStudioProject = useCallback((): StudioProject => {
    const now = Date.now()
    const preset = COVER_PRESETS[Math.floor(now / 1000) % COVER_PRESETS.length]
    const created: StudioProject = {
      id: `studio-work-${now}`,
      title: 'Nouvelle œuvre',
      creator: 'Votre Studio',
      genre: 'Action',
      pricingModel: 'subscription',
      price: 2.49,
      subscriptionCadence: 'daily-1',
      subscriberPricePolicy: 'notice-30d',
      priceHistory: [],
      summary: '',
      coverImage: preset.src,
      accentHex: preset.accent,
      status: 'draft',
      updatedAt: now,
      chapters: [
        {
          id: `ch-${now}-1`,
          title: 'Chapitre 1 — Ouverture',
          status: 'draft',
          isFree: true,
          authorNote: '',
          plates: [],
          updatedAt: now,
        },
      ],
    }
    commitState((prev) => ({
      ...prev,
      studioProjects: [created, ...prev.studioProjects],
    }))
    return created
  }, [commitState])

  const updateStudioProject = useCallback((projectId: string, patch: Partial<StudioProject>) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: Date.now() } : p,
      ),
    }))
  }, [commitState])

  const reviseProjectPricing = useCallback(
    (
      projectId: string,
      input: {
        pricingModel: PricingModel
        price: number
        subscriptionCadence: SubscriptionCadence
        reason: string
        subscriberPolicy?: SubscriberPricePolicy
      },
    ) => {
      commitState((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) => {
          if (p.id !== projectId) return p
          const cleanPrice = input.pricingModel === 'free' ? 0 : Math.max(0, Math.round(input.price * 100) / 100)
          const hasChanged =
            p.pricingModel !== input.pricingModel ||
            Math.round(p.price * 100) !== Math.round(cleanPrice * 100) ||
            (input.pricingModel === 'subscription' && p.subscriptionCadence !== input.subscriptionCadence)

          const now = Date.now()
          const nextHistory = [...(p.priceHistory ?? [])]
          if (p.status === 'published' && hasChanged) {
            const revision: PriceRevision = {
              id: `rev-${now}`,
              changedAt: now,
              previousModel: p.pricingModel,
              previousPrice: p.price,
              previousCadence: p.pricingModel === 'subscription' ? p.subscriptionCadence : undefined,
              nextModel: input.pricingModel,
              nextPrice: cleanPrice,
              nextCadence: input.pricingModel === 'subscription' ? input.subscriptionCadence : undefined,
              reason: input.reason.trim() || 'Ajustement tarifaire par le créateur',
              subscriberPolicy: input.subscriberPolicy,
            }
            nextHistory.unshift(revision)
          }

          return {
            ...p,
            pricingModel: input.pricingModel,
            price: cleanPrice,
            subscriptionCadence: input.subscriptionCadence,
            subscriberPricePolicy: input.subscriberPolicy ?? p.subscriberPricePolicy ?? 'notice-30d',
            priceHistory: nextHistory,
            updatedAt: now,
          }
        }),
      }))
    },
    [commitState],
  )

  const deleteStudioProject = useCallback((projectId: string) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.filter((p) => p.id !== projectId),
    }))
  }, [commitState])

  const addChapter = useCallback((projectId: string): StudioChapter => {
    const now = Date.now()
    let created: StudioChapter = {
      id: `ch-${now}`,
      title: 'Nouveau chapitre',
      status: 'draft',
      isFree: false,
      authorNote: '',
      plates: [],
      updatedAt: now,
    }
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) => {
        if (p.id !== projectId) return p
        const nextNum = p.chapters.length + 1
        created = {
          id: `ch-${now}-${nextNum}`,
          title: `Chapitre ${nextNum}`,
          status: 'draft',
          isFree: nextNum === 1,
          authorNote: '',
          plates: [],
          updatedAt: now,
        }
        return { ...p, chapters: [...p.chapters, created], updatedAt: now }
      }),
    }))
    return created
  }, [commitState])

  const updateChapter = useCallback(
    (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => {
      commitState((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                chapters: p.chapters.map((ch) =>
                  ch.id === chapterId ? { ...ch, ...patch, updatedAt: Date.now() } : ch,
                ),
              },
        ),
      }))
    },
    [commitState],
  )

  const deleteChapter = useCallback((projectId: string, chapterId: string) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              updatedAt: Date.now(),
              chapters: p.chapters.filter((ch) => ch.id !== chapterId),
            },
      ),
    }))
  }, [commitState])

  const moveChapter = useCallback((projectId: string, chapterId: string, dir: -1 | 1) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) => {
        if (p.id !== projectId) return p
        const idx = p.chapters.findIndex((c) => c.id === chapterId)
        const target = idx + dir
        if (idx < 0 || target < 0 || target >= p.chapters.length) return p
        const next = [...p.chapters]
        const [item] = next.splice(idx, 1)
        next.splice(target, 0, item)
        return { ...p, chapters: next, updatedAt: Date.now() }
      }),
    }))
  }, [commitState])

  const addPlatesToChapter = useCallback((projectId: string, chapterId: string, newPlates: StudioPlate[]) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              updatedAt: Date.now(),
              chapters: p.chapters.map((ch) =>
                ch.id === chapterId
                  ? { ...ch, plates: [...ch.plates, ...newPlates], updatedAt: Date.now() }
                  : ch,
              ),
            },
      ),
    }))
  }, [commitState])

  const movePlate = useCallback((projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) => {
        if (p.id !== projectId) return p
        return {
          ...p,
          updatedAt: Date.now(),
          chapters: p.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch
            const idx = ch.plates.findIndex((pl) => pl.id === plateId)
            const target = idx + dir
            if (idx < 0 || target < 0 || target >= ch.plates.length) return ch
            const next = [...ch.plates]
            const [item] = next.splice(idx, 1)
            next.splice(target, 0, item)
            return { ...ch, plates: next, updatedAt: Date.now() }
          }),
        }
      }),
    }))
  }, [commitState])

  const deletePlate = useCallback((projectId: string, chapterId: string, plateId: string) => {
    commitState((prev) => ({
      ...prev,
      studioProjects: prev.studioProjects.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              updatedAt: Date.now(),
              chapters: p.chapters.map((ch) =>
                ch.id === chapterId
                  ? { ...ch, plates: ch.plates.filter((pl) => pl.id !== plateId), updatedAt: Date.now() }
                  : ch,
              ),
            },
      ),
    }))
  }, [commitState])

  return {
    ...state,
    publishedStudioWorks,
    storageWarning,
    toggleFavorite,
    unlockWork,
    toggleFollowCreator,
    saveProgress,
    updateReaderPrefs,
    createStudioProject,
    updateStudioProject,
    reviseProjectPricing,
    deleteStudioProject,
    addChapter,
    updateChapter,
    deleteChapter,
    moveChapter,
    addPlatesToChapter,
    movePlate,
    deletePlate,
  }
}
