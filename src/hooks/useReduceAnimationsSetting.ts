import { useSyncExternalStore, useCallback } from 'react'

export const ANIMATIONS_SETTING_STORAGE_KEY = 'junction_animations_enabled_v1'
const ANIMATIONS_CHANGED_EVENT = 'junction_animations_changed'

let cachedEnabled: boolean | null = null
const listeners = new Set<() => void>()
let storageInitialized = false

function readStoredPreference(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const stored = localStorage.getItem(ANIMATIONS_SETTING_STORAGE_KEY)
    if (stored !== null) {
      return stored !== 'false'
    }
  } catch {
    // Fallback to enabled
  }
  return true
}

export function applyAnimationsPreferenceToDOM(enabled: boolean): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('reduce-all-animations', !enabled)
  root.setAttribute('data-animations', enabled ? 'enabled' : 'disabled')
}

function getSnapshot(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readStoredPreference()
    applyAnimationsPreferenceToDOM(cachedEnabled)
  }
  return cachedEnabled
}

function getServerSnapshot(): boolean {
  return true
}

function notifyAll(): void {
  listeners.forEach((cb) => cb())
}

function ensureGlobalSync(): void {
  if (storageInitialized || typeof window === 'undefined') return
  storageInitialized = true

  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === ANIMATIONS_SETTING_STORAGE_KEY) {
      const next = e.newValue !== 'false'
      if (next !== cachedEnabled) {
        cachedEnabled = next
        applyAnimationsPreferenceToDOM(next)
        notifyAll()
      }
    }
  })

  window.addEventListener(ANIMATIONS_CHANGED_EVENT, (e: Event) => {
    const custom = e as CustomEvent<{ enabled: boolean }>
    if (custom.detail && typeof custom.detail.enabled === 'boolean') {
      if (custom.detail.enabled !== cachedEnabled) {
        cachedEnabled = custom.detail.enabled
        applyAnimationsPreferenceToDOM(custom.detail.enabled)
        notifyAll()
      }
    }
  })
}

function subscribe(callback: () => void): () => void {
  ensureGlobalSync()
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

export function getAnimationsEnabledSnapshot(): boolean {
  return getSnapshot()
}

export function subscribeAnimationsEnabled(callback: () => void): () => void {
  return subscribe(callback)
}

/**
 * Shared singleton setting hook controlling user preference to enable/disable
 * all motion and animations across PIXEL (persisted per browser in localStorage).
 */
export function useReduceAnimationsSetting() {
  const isAnimationsEnabled = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  const setAnimationsEnabled = useCallback((enabled: boolean) => {
    cachedEnabled = enabled
    applyAnimationsPreferenceToDOM(enabled)
    try {
      localStorage.setItem(ANIMATIONS_SETTING_STORAGE_KEY, String(enabled))
      window.dispatchEvent(
        new CustomEvent(ANIMATIONS_CHANGED_EVENT, { detail: { enabled } })
      )
    } catch (err) {
      console.warn('Failed to save animations preference:', err)
    }
    notifyAll()
  }, [])

  const toggleAnimations = useCallback(() => {
    const next = !getSnapshot()
    setAnimationsEnabled(next)
  }, [setAnimationsEnabled])

  return {
    isAnimationsEnabled,
    animationsDisabled: !isAnimationsEnabled,
    setAnimationsEnabled,
    toggleAnimations,
  }
}
