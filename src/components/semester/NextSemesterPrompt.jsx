import { hasSemesterEnded } from '@/lib/semesterUtils'
import { selectActiveSemester } from '@/store/selectors'
import { useStore } from '@/store/useStore'
import { NextSemesterDialog } from './NextSemesterDialog'

const NOTHING_TO_CLOSE = () => {}

export function NextSemesterPrompt() {
  const semester = useStore(selectActiveSemester)
  const noneMode = useStore(s => s.settings?.semesterMode === 'none')
  const dismissed = useStore(s => Boolean(s.dismissedNextSemester?.[s.activeSemesterId]))
  const dismissNextSemester = useStore(s => s.dismissNextSemester)

  if (noneMode || dismissed || !hasSemesterEnded(semester, new Date())) return null

  return (
    <NextSemesterDialog key={semester.id} semester={semester} onDone={NOTHING_TO_CLOSE}
      onCancel={() => dismissNextSemester(semester.id)} />
  )
}
