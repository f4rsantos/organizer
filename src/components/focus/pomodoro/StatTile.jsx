export function StatTile({ label, value }) {
  return (
    <div className="grid content-between gap-1 rounded-2xl bg-secondary p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
