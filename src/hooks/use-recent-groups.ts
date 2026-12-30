'use client'

import { useMemo, useSyncExternalStore } from 'react'
import type { RecentGroup } from '@/types'

const RECENT_GROUPS_KEY = 'roommate_recent_groups'
const RECENT_GROUPS_EVENT = 'roommate-recent-groups-updated'

// subscribes to cross-tab and in-tab localStorage updates for recent groups
function subscribeRecentGroups(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange)
  window.addEventListener(RECENT_GROUPS_EVENT, onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener(RECENT_GROUPS_EVENT, onStoreChange)
  }
}

// reads the raw recent groups json string from browser localStorage
function getRecentGroupsSnapshot(): string {
  try {
    return localStorage.getItem(RECENT_GROUPS_KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

// returns null during ssr so client hydration waits before reading localStorage
function getServerRecentGroupsSnapshot(): null {
  return null
}

function writeRecentGroups(groups: RecentGroup[]) {
  try {
    localStorage.setItem(RECENT_GROUPS_KEY, JSON.stringify(groups))
    window.dispatchEvent(new Event(RECENT_GROUPS_EVENT))
  } catch {
    // Ignore storage errors (e.g., quota exceeded, private mode)
  }
}

export function useRecentGroups() {
  const rawRecentGroups = useSyncExternalStore(
    subscribeRecentGroups,
    getRecentGroupsSnapshot,
    getServerRecentGroupsSnapshot
  )
  const isLoaded = rawRecentGroups !== null

  const recentGroups = useMemo<RecentGroup[]>(() => {
    if (!rawRecentGroups) return []
    try {
      const parsed: unknown = JSON.parse(rawRecentGroups)
      return Array.isArray(parsed) ? (parsed as RecentGroup[]) : []
    } catch {
      return []
    }
  }, [rawRecentGroups])

  // prepends a group to the device-local recent list (deduplicated, max 20 entries)
  const saveRecentGroup = (group: { id: string; name: string }) => {
    const newEntry: RecentGroup = {
      id: group.id,
      name: group.name,
      visited_at: new Date().toISOString(),
    }
    const updated = [newEntry, ...recentGroups.filter((g) => g.id !== group.id)].slice(0, 20)
    writeRecentGroups(updated)
  }

  // removes a group from this device's recent history without affecting database records
  const removeRecentGroup = (groupId: string) => {
    const updated = recentGroups.filter((g) => g.id !== groupId)
    writeRecentGroups(updated)
  }

  return {
    recentGroups,
    isLoaded,
    saveRecentGroup,
    removeRecentGroup,
  }
}
