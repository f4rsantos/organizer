import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { PresetOverlay } from '@/components/presets/PresetOverlay'
import { NextSemesterDialog } from './NextSemesterDialog'

export function NextSemesterActions({ t, semester }) {
  const [picking, setPicking] = useState(false)
  const [request, setRequest] = useState(null)
  const close = () => setRequest(null)
  const reviewPreset = presetKey => {
    setPicking(false)
    setRequest({ presetKey })
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border/40 pt-3">
      <Button variant="outline" className="w-full" onClick={() => setRequest({})}>{t.startNextSemester}</Button>
      <Button variant="ghost" className="w-full" onClick={() => setPicking(true)}>{t.loadPreset}</Button>
      <PresetOverlay open={picking} onClose={() => setPicking(false)} onPick={reviewPreset} />
      {request && <NextSemesterDialog semester={semester} {...request} onDone={close} onCancel={close} />}
    </div>
  )
}
