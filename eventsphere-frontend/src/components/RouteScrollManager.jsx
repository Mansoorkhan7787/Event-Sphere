import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Keep search/filter changes in place, but start each new page at the top.
export function RouteScrollManager() {
  const { pathname, hash } = useLocation()
  const previousPath = useRef(null)

  useLayoutEffect(() => {
    const pathChanged = previousPath.current !== pathname
    previousPath.current = pathname

    if (!hash) {
      if (pathChanged) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return undefined
    }

    let targetId
    try { targetId = decodeURIComponent(hash.slice(1)) } catch { targetId = hash.slice(1) }
    let observer
    let timer
    const scrollToTarget = () => {
      const target = document.getElementById(targetId)
      if (!target) return false
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
      return true
    }
    // Route transitions and lazy-loaded content may mount the target later.
    if (!scrollToTarget()) {
      observer = new MutationObserver(() => {
        if (scrollToTarget()) {
          observer.disconnect()
          clearTimeout(timer)
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })
      timer = setTimeout(() => observer.disconnect(), 10000)
    }
    return () => { observer?.disconnect(); clearTimeout(timer) }
  }, [pathname, hash])

  return null
}
