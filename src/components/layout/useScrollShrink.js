import { useCallback, useEffect, useState } from 'react'
import { nextShrunk } from '@/lib/motion/scrollShrink'

export function useScrollShrink(resetKey) {
  const [state, setState] = useState({ key: resetKey, shrunk: false })
  const shrunk = state.key === resetKey && state.shrunk

  useEffect(() => {
    const lastTops = new WeakMap()
    const onScroll = event => {
      const target = event.target
      if (!(target instanceof Element)) return
      const top = target.scrollTop
      const delta = top - (lastTops.get(target) ?? top)
      lastTops.set(target, top)
      setState(prev => {
        const current = prev.key === resetKey && prev.shrunk
        const next = nextShrunk(current, { top, delta })
        return next === current && prev.key === resetKey ? prev : { key: resetKey, shrunk: next }
      })
    }
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', onScroll, { capture: true })
  }, [resetKey])

  const setShrunk = useCallback(value => setState({ key: resetKey, shrunk: value }), [resetKey])

  return [shrunk, setShrunk]
}
