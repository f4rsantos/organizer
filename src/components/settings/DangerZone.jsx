import { useState } from 'react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export function DangerZone({ semesterId }) {
  const [confirming, setConfirming] = useState(false)
  const deleteSemester = useStore(s => s.deleteSemester)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  return (
    <div className="px-2">
      <button type="button" onClick={() => setConfirming(true)}
        className="rounded-full px-1 py-1.5 text-sm text-destructive/80 underline-offset-4 transition-colors hover:text-destructive hover:underline">
        {t.deleteSemester}
      </button>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming}
        title={t.deleteSemesterTitle} description={t.deleteSemesterDesc}
        onConfirm={() => deleteSemester(semesterId)} />
    </div>
  )
}
