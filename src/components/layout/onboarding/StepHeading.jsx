export function StepHeading({ eyebrow, title, desc }) {
  return (
    <div className="mb-6 space-y-1.5">
      {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{eyebrow}</p>}
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
      {desc && <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>}
    </div>
  )
}
