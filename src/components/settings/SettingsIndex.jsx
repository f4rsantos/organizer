import { ChevronLeft, ChevronRight } from 'lucide-react'
import { LiquidHighlight } from '@/components/common/LiquidHighlight'
import { cn } from '@/lib/utils'
import { SectionIcon } from './SettingsSection'

const SECTION_ENTER = 'animate-in fade-in-0 slide-in-from-bottom-3 duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:animate-none'

function groupSections(sections) {
  const groups = []
  for (const section of sections) {
    const group = groups.find(g => g.label === section.group)
    if (group) group.sections.push(section)
    else groups.push({ label: section.group, sections: [section] })
  }
  return groups
}

function Overline({ isFirst, children }) {
  return <p className={cn('px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground', !isFirst && 'pt-5')}>{children}</p>
}

function IndexRow({ section, onSelect }) {
  return (
    <button type="button" onClick={() => onSelect(section.id)}
      className="flex min-h-14 w-full items-center gap-3 px-5 text-left transition-colors hover:bg-secondary/60 [&+&]:shadow-[inset_0_1px_0_var(--border)]">
      <SectionIcon section={section.id} />
      <span className="shrink-0 text-sm font-medium">{section.label}</span>
      <span className="ml-auto min-w-0 truncate pl-3 text-right text-sm text-muted-foreground">{section.summary}</span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  )
}

function SplitItem({ section, active, onSelect }) {
  return (
    <button type="button" onClick={() => onSelect(section.id)} aria-current={active ? 'true' : undefined}
      className={cn('relative flex h-10 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-medium transition-[color,background-color,scale] duration-(--dur-snappy) ease-(--spring-snappy) active:scale-[0.98]',
        active ? 'text-accent-foreground' : 'text-muted-foreground hover:bg-card hover:text-foreground')}>
      <SectionIcon section={section.id} className={active ? 'text-current' : undefined} />
      <span className="truncate">{section.label}</span>
    </button>
  )
}

function SectionDetail({ section }) {
  return (
    <div id={`settings-section-${section.id}`} className="grid min-w-0 grid-cols-1 gap-4">
      {section.content}
    </div>
  )
}

export function SettingsIndex({ sections, activeId, onSelect, onBack, isDesktop, backLabel, footer }) {
  const active = sections.find(section => section.id === activeId) ?? null
  const groups = groupSections(sections)

  if (isDesktop) {
    const shown = active ?? sections[0]
    return (
      <div className="grid grid-cols-[13rem_minmax(0,1fr)] items-start gap-8">
        <nav className="sticky top-0 grid gap-0.5">
          <LiquidHighlight selector='[aria-current="true"]' activeKey={shown?.id} className="rounded-2xl" />
          {groups.map((group, index) => (
            <div key={group.label} className="contents">
              <Overline isFirst={index === 0}>{group.label}</Overline>
              {group.sections.map(section => (
                <SplitItem key={section.id} section={section} active={section.id === shown?.id} onSelect={onSelect} />
              ))}
            </div>
          ))}
          <div className="pt-6">{footer}</div>
        </nav>
        {shown && (
          <section key={shown.id} className={cn('grid min-w-0 gap-5', SECTION_ENTER)}>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">{shown.label}</h2>
            <div className={cn('min-w-0', !shown.bare && 'rounded-3xl bg-card p-5')}><SectionDetail section={shown} /></div>
          </section>
        )}
      </div>
    )
  }

  if (active) {
    return (
      <section className={cn('grid min-w-0 grid-cols-1 gap-4', SECTION_ENTER)}>
        <button type="button" onClick={onBack}
          className="-ml-2 flex h-10 w-fit items-center gap-1 rounded-full pr-3 pl-1 text-sm font-medium text-muted-foreground hover:bg-card hover:text-foreground">
          <ChevronLeft className="h-5 w-5" /> {backLabel}
        </button>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{active.label}</h2>
        <div className={cn('min-w-0', !active.bare && 'rounded-3xl bg-card p-5')}><SectionDetail section={active} /></div>
      </section>
    )
  }

  return (
    <div className="grid gap-6">
      {groups.map(group => (
        <section key={group.label} className="grid gap-2">
          <p className="px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{group.label}</p>
          <div className="overflow-hidden rounded-3xl bg-card">
            {group.sections.map(section => <IndexRow key={section.id} section={section} onSelect={onSelect} />)}
          </div>
        </section>
      ))}
      {footer}
    </div>
  )
}
