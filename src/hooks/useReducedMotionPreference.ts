import { useSyncExternalStore } from 'react'
import {
  getAnimationsEnabledSnapshot,
  subscribeAnimationsEnabled,
} from './useReduceAnimationsSetting'

let mediaQuery: MediaQueryList | null = null

function getMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null
  }
  if (!mediaQuery) {
    mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  }
  return mediaQuery
}

function subscribe(callback: () => void): () => void {
  const mq = getMediaQuery()
  if (mq) {
    mq.addEventListener('change', callback)
  }
  const unsubUserPref = subscribeAnimationsEnabled(callback)
  return () => {
    if (mq) mq.removeEventListener('change', callback)
    unsubUserPref()
  }
}

function getSnapshot(): boolean {
  const osReduced = getMediaQuery()?.matches ?? false
  const userDisabled = !getAnimationsEnabledSnapshot()
  return osReduced || userDisabled
}

function getServerSnapshot(): boolean {
  return false
}

/**
 * Shared singleton hook combining OS `prefers-reduced-motion` AND the user's
 * in-app Profile Menu "Disable Animations" preference via a single global store.
 */
export function useReducedMotionPreference(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
