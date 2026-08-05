import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Matches sticky header height (h-16) plus breathing room. */
const HEADER_OFFSET = 72
const MAX_RETRIES = 40
const RETRY_MS = 50

function scrollToId(id: string): boolean {
  const target = document.getElementById(id)
  if (!target) return false

  const top = target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  target.focus({ preventScroll: true })
  return true
}

/**
 * SPA-safe hash scrolling: runs after route paint, retries until the
 * target id exists, and listens for native hashchange events.
 */
export function HashScroll() {
  const location = useLocation()

  useEffect(() => {
    let cancelled = false
    let attempts = 0
    let retryTimer: number | undefined
    let frame = 0

    const clearRetry = () => {
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer)
        retryTimer = undefined
      }
    }

    const scrollToHash = () => {
      if (cancelled) return

      if (!location.hash) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      const id = decodeURIComponent(location.hash.slice(1))
      if (!id) return

      if (scrollToId(id)) {
        clearRetry()
        return
      }

      // Route may still be mounting (splash → HomePage). Retry briefly.
      if (attempts < MAX_RETRIES) {
        attempts += 1
        retryTimer = window.setTimeout(scrollToHash, RETRY_MS)
      }
    }

    const onHashChange = () => {
      attempts = 0
      clearRetry()
      scrollToHash()
    }

    frame = window.requestAnimationFrame(scrollToHash)
    window.addEventListener('hashchange', onHashChange)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      clearRetry()
      window.removeEventListener('hashchange', onHashChange)
    }
  }, [location.pathname, location.hash])

  return null
}
