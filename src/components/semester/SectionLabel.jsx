export function SectionLabel({ children, action }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{children}</h3>
      {action}
    </div>
  )
}
