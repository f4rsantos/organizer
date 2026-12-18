import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { describeOpRows, totalOpCount } from '../runSummary'

function OpRow({ op, t }) {
  const fallbackLabel = op.entityType === 'note'
    ? t.aiTargetUntitled
    : (t[op.entityType] || op.entityType || '')
  return (
    <li className="flex items-baseline gap-3 py-2 text-sm">
      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{op.verb}</span>
      <span className="min-w-0 truncate font-medium">{op.label || fallbackLabel}</span>
    </li>
  )
}

export function PlanConfirmPane({ run, onCommit, onDiscard, t }) {
  if (!run) return null
  const ops = run.ops ?? []
  if (!ops.length) return null
  const store = useStore.getState()
  const rows = describeOpRows(ops, t, store)
  const opCount = totalOpCount(ops)

  return (
    <div className="rounded-3xl bg-background p-4 shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-base font-semibold">{t.aiConfirmHeading}</p>
        <span className="text-xs tabular-nums text-muted-foreground">{(t.aiConfirmOpCount ?? '').replace('{count}', opCount)}</span>
      </div>
      <ul className="mt-1 max-h-48 divide-y divide-border overflow-y-auto">
        {rows.map((op, index) => <OpRow key={op.id ?? index} op={op} t={t} />)}
      </ul>
      <div className="mt-3 flex items-center justify-end gap-2">
        <Button size="sm" variant="ghost" className="rounded-full" onClick={() => onDiscard(run.id)}>{t.aiConfirmDiscard}</Button>
        <Button size="sm" className="rounded-full px-4" onClick={() => onCommit(run.id)}>{t.aiConfirmApprove}</Button>
      </div>
    </div>
  )
}
