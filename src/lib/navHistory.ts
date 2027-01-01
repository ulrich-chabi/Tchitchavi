export type HistoryEntry = {
  url: string
  label: string
  scrollY: number
}

type NavSnapshot = {
  stack: HistoryEntry[]
  cursor: number
}

const SERVER_SNAPSHOT: NavSnapshot = { stack: [], cursor: 0 }
let snapshot: NavSnapshot = { stack: [], cursor: 0 }
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function currentLocationUrl(): string {
  if (typeof window === 'undefined') return '/'
  return (window.location.pathname || '/') + window.location.search
}

export function initNavHistory(initialLabel: string) {
  if (snapshot.stack.length > 0) return
  const url = currentLocationUrl()
  snapshot = {
    stack: [{ url, label: initialLabel, scrollY: 0 }],
    cursor: 0,
  }
  const existing = window.history.state as { navIdx?: number } | null
  if (typeof existing?.navIdx !== 'number') {
    window.history.replaceState({ ...(existing ?? {}), navIdx: 0 }, '', url)
  }
}

export function subscribeNavHistory(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getNavHistorySnapshot(): NavSnapshot {
  return snapshot
}

export function getNavHistoryServerSnapshot(): NavSnapshot {
  return SERVER_SNAPSHOT
}

export function pushNavHistory(nextUrl: string, nextLabel: string): boolean {
  const liveCurrentUrl = currentLocationUrl()
  if (liveCurrentUrl === nextUrl) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return false
  }

  const prev = snapshot
  const currentEntry: HistoryEntry = {
    ...(prev.stack[prev.cursor] ?? { url: liveCurrentUrl, label: 'Accueil', scrollY: 0 }),
    url: liveCurrentUrl,
    scrollY: window.scrollY,
  }
  const nextStack = [
    ...prev.stack.slice(0, prev.cursor),
    currentEntry,
    { url: nextUrl, label: nextLabel, scrollY: 0 },
  ]
  const nextCursor = nextStack.length - 1
  snapshot = { stack: nextStack, cursor: nextCursor }
  window.history.pushState({ navIdx: nextCursor }, '', nextUrl)
  emit()
  window.scrollTo({ top: 0, behavior: 'smooth' })
  return true
}

export function syncNavHistoryOnPopState(state: unknown, fallbackLabel: string): number {
  const stateIdx = (state as { navIdx?: number } | null)?.navIdx
  const prev = snapshot

  if (typeof stateIdx === 'number' && stateIdx >= 0 && stateIdx < prev.stack.length) {
    const updatedStack = prev.stack.map((entry, idx) =>
      idx === prev.cursor ? { ...entry, scrollY: window.scrollY } : entry,
    )
    const restoreScrollY = updatedStack[stateIdx]?.scrollY ?? 0
    snapshot = { stack: updatedStack, cursor: stateIdx }
    emit()
    return restoreScrollY
  }

  snapshot = {
    stack: [{ url: currentLocationUrl(), label: fallbackLabel, scrollY: 0 }],
    cursor: 0,
  }
  emit()
  return 0
}
