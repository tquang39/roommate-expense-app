'use client'

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'

export interface OfflineSnapshotState<T> {
  data: T | null
  isOnline: boolean
  isUsingSnapshot: boolean
  savedAt: string | null
}

interface StoredSnapshot<T> {
  data: T
  saved_at: string
}

const SNAPSHOT_KEY_PREFIX = 'roommate_group_snapshot_'

// subscribes to browser online/offline connectivity changes
function subscribeOnline(onStoreChange: () => void) {
  window.addEventListener('online', onStoreChange)
  window.addEventListener('offline', onStoreChange)
  return () => {
    window.removeEventListener('online', onStoreChange)
    window.removeEventListener('offline', onStoreChange)
  }
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine
}

function getServerOnlineSnapshot(): boolean {
  return true
}

// subscribes to cross-tab storage updates and offline transitions for group snapshots
function subscribeSnapshot(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange)
  window.addEventListener('offline', onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener('offline', onStoreChange)
  }
}

function getServerSnapshot(): null {
  return null
}

/**
 * Persists the latest group dashboard payload to localStorage so members
 * can still view balances and VietQR details when temporarily offline.
 */
export function useOfflineSnapshot<T>(
  groupId: string,
  liveData: T | null
): OfflineSnapshotState<T> {
  const storageKey = `${SNAPSHOT_KEY_PREFIX}${groupId}`

  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  )

  const getSnapshot = useCallback((): string | null => {
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  }, [storageKey])

  const rawSnapshot = useSyncExternalStore(
    subscribeSnapshot,
    getSnapshot,
    getServerSnapshot
  )

  // persists the latest live payload to localStorage for offline fallback
  useEffect(() => {
    if (!liveData) return
    const payload: StoredSnapshot<T> = {
      data: liveData,
      saved_at: new Date().toISOString(),
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload))
    } catch {
      // ignore
    }
  }, [storageKey, liveData])

  const needsCachedSnapshot = !isOnline || !liveData

  // parses the stored snapshot json only when offline or when live data is unavailable
  const cached = useMemo<StoredSnapshot<T> | null>(() => {
    if (!needsCachedSnapshot || !rawSnapshot) return null
    try {
      const parsed = JSON.parse(rawSnapshot) as Partial<StoredSnapshot<T>>
      if (
        parsed &&
        'data' in parsed &&
        typeof parsed.saved_at === 'string'
      ) {
        return { data: parsed.data as T, saved_at: parsed.saved_at }
      }
      return null
    } catch {
      return null
    }
  }, [needsCachedSnapshot, rawSnapshot])

  return {
    data: liveData ?? cached?.data ?? null,
    isOnline,
    isUsingSnapshot: needsCachedSnapshot,
    savedAt: cached?.saved_at ?? null,
  }
}
