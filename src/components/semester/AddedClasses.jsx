import { SectionLabel } from './SectionLabel'

export function AddedClasses({ t, classes }) {
  if (!classes.length) return null
  return (
    <section className="space-y-1.5">
      <SectionLabel>{t.nextSemesterNewClasses}</SectionLabel>
      <ul className="flex flex-wrap gap-1.5">
        {classes.map(cls => (
          <li key={cls.name} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cls.color }} />
            {cls.name}
          </li>
        ))}
      </ul>
    </section>
  )
}
