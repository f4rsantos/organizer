import { Button } from '@/components/ui/button'

export function FocusControls({ t, clock, isBreak, onReset }) {
  const { running, totalElapsed, start, pause, resume, skipBreak } = clock
  if (isBreak) return <Button variant="outline" onClick={skipBreak}>{t.focusSkipBreak}</Button>
  if (running) return <Button variant="outline" onClick={pause} className="w-28">{t.focusPause}</Button>
  if (totalElapsed === 0) return <Button onClick={start} className="w-28">{t.focusStart}</Button>
  return (
    <>
      <Button onClick={resume} className="w-28">{t.focusResume}</Button>
      <Button variant="ghost" size="sm" onClick={onReset}>{t.focusReset}</Button>
    </>
  )
}
