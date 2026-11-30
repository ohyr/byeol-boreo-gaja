declare global {
  interface Window {
    /** Development-only handles for poking at the app from the console or a browser test. */
    __byeol?: Record<string, unknown>
  }
}

/** Publishes `value` as `window.__byeol[key]` in development builds; a no-op in production and in tests. */
export function exposeDebug(key: string, value: unknown): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return
  window.__byeol = { ...window.__byeol, [key]: value }
}
