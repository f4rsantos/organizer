import { useEffect, useState } from 'react'
import { fetchPreset } from '@/lib/presets'
import { useStore } from '@/store/useStore'

export function useNextPreset(presetKey) {
  const setPresetUpdatedAt = useStore(s => s.setPresetUpdatedAt)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!presetKey) return
    let cancelled = false
    fetchPreset(presetKey, setPresetUpdatedAt)
      .then(data => { if (!cancelled) setResult({ key: presetKey, data }) })
      .catch(() => { if (!cancelled) setResult({ key: presetKey, failed: true }) })
    return () => { cancelled = true }
  }, [presetKey, setPresetUpdatedAt])

  if (!presetKey) return { status: 'none', preset: null }
  if (result?.key !== presetKey) return { status: 'loading', preset: null }
  return result.failed ? { status: 'failed', preset: null } : { status: 'ready', preset: result }
}
