import { Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getNextPresetKey } from '@/lib/presets'
import { hasSemesterEnded } from '@/lib/semesterUtils'
import { useStrings } from '@/lib/strings'
import { useStore } from '@/store/useStore'
import { NextSemesterForm } from './NextSemesterForm'
import { useNextPreset } from './useNextPreset'

function nextPresetKeyOf(semester) {
  return semester.presetKey ? getNextPresetKey(semester.presetKey, semester.previousPresetKey) : null
}

function descriptionFor(t, status) {
  if (status === 'loading') return t.presetLoading
  if (status === 'failed') return `${t.presetError} ${t.nextSemesterManualDesc}`
  return status === 'none' ? t.nextSemesterManualDesc : t.nextSemesterDesc
}

export function NextSemesterDialog({ semester, presetKey = nextPresetKeyOf(semester), onDone, onCancel }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const { status, preset } = useNextPreset(presetKey)

  return (
    <Dialog open onOpenChange={(open, details) => { if (!open && details.reason === 'escape-key') onCancel() }}>
      <DialogContent showCloseButton={false}
        className="max-h-[85dvh] gap-0 overflow-hidden p-0 sm:max-w-md short:max-h-[95dvh]">
        <DialogHeader className="shrink-0 px-5 pt-5 pb-4 short:pt-3 short:pb-2">
          <DialogTitle>{hasSemesterEnded(semester, new Date()) ? t.nextSemesterTitle : t.nextSemester}</DialogTitle>
          <DialogDescription>{descriptionFor(t, status)}</DialogDescription>
        </DialogHeader>
        {status === 'loading'
          ? <Loader2 className="mx-auto mb-8 h-5 w-5 animate-spin text-muted-foreground" />
          : <NextSemesterForm t={t} lang={lang} semester={semester} preset={preset} onDone={onDone} onCancel={onCancel} />}
      </DialogContent>
    </Dialog>
  )
}
