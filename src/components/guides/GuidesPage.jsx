import { Fragment, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, CalendarClock, CalendarDays, CheckSquare, ChevronRight, Cloud, GraduationCap, Kanban, LayoutGrid,
  MonitorSmartphone, Search, Settings, StickyNote, Target, Timer, Users, ArrowLeftRight, X, Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useGuides, GUIDE_SECTIONS } from '@/lib/guides'
import { splitGuideText } from '@/lib/guides/text'
import { adjacentGuides, filterGuideSections } from '@/lib/guides/navigation'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { TomatoIcon } from '@/components/icons/TomatoIcon'
import { GUIDE_SCENES } from './scenes'
import { Button } from '@/components/ui/button'
import '@/components/layout/onboarding/tour.css'
import './guides.css'

const GUIDE_ICONS = {
  tasks: CheckSquare, kanban: Kanban, grades: GraduationCap, calendar: CalendarDays, focus: Timer,
  notes: StickyNote, eisenhower: LayoutGrid, habits: Target, quickAction: Zap,
  googleCalendar: CalendarClock, eiCalendar: CalendarDays, pomodoro: TomatoIcon, standby: MonitorSmartphone,
  firebaseSync: Cloud, collab: Users, dataTransfer: ArrowLeftRight, settings: Settings,
}

const OVERLINE = 'text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground'

function sectionOf(id) {
  return GUIDE_SECTIONS.find(section => section.entries.includes(id))?.id
}

function GuideSearch({ value, onChange, placeholder }) {
  return (
    <label className="flex h-10 min-w-0 items-center gap-2 rounded-full bg-card px-4 shadow-[inset_0_0_0_1px_var(--border)]">
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
    </label>
  )
}

function GuideIndex({ sections, g, onOpen }) {
  return (
    <div className="grid gap-6">
      {sections.map(section => (
        <section key={section.id} className="grid gap-2">
          <h2 className="px-1 font-heading text-base font-semibold">{g.sections[section.id]}</h2>
          <div className="divide-y divide-border overflow-hidden rounded-3xl bg-card">
            {section.entries.map(id => {
              const Icon = GUIDE_ICONS[id] ?? Settings
              return (
                <button key={id} type="button" onClick={() => onOpen(id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{g.entries[id].title}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground">{g.entries[id].summary}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function GuideRail({ sections, g, activeId, onOpen }) {
  return (
    <nav className="grid content-start gap-5">
      {sections.map(section => (
        <div key={section.id} className="grid gap-0.5">
          <p className={cn(OVERLINE, 'px-3 pb-1')}>{g.sections[section.id]}</p>
          {section.entries.map(id => (
            <button key={id} type="button" onClick={() => onOpen(id)} aria-current={id === activeId ? 'page' : undefined}
              className={cn('rounded-full px-3 py-1.5 text-left text-sm transition-colors',
                id === activeId ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}>
              {g.entries[id].title}
            </button>
          ))}
        </div>
      ))}
    </nav>
  )
}

function PagerCard({ label, title, align, onClick }) {
  return (
    <button type="button" onClick={onClick}
      className={cn('grid gap-0.5 rounded-2xl bg-card p-4 transition-colors hover:bg-secondary', align === 'end' && 'text-right')}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold">{title}</span>
    </button>
  )
}

function SettingPath({ steps }) {
  return (
    <span className="mx-0.5 inline-flex max-w-full flex-wrap items-center gap-x-1 rounded-full bg-card px-2.5 align-baseline text-[13px] leading-6 font-medium ring-1 ring-inset ring-border">
      {steps.map((step, index) => (
        <Fragment key={step}>
          {index > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />}
          {step}
        </Fragment>
      ))}
    </span>
  )
}

function GuideParagraph({ text }) {
  return (
    <p className="text-[15px] leading-7">
      {splitGuideText(text).map((piece, index) => (
        piece.path ? <SettingPath key={index} steps={piece.path} /> : <Fragment key={index}>{piece.text}</Fragment>
      ))}
    </p>
  )
}

function GuideArticle({ id, g, t, sceneProps, onOpen }) {
  const entry = g.entries[id]
  const Scene = GUIDE_SCENES[id]
  const { previous, next } = adjacentGuides(GUIDE_SECTIONS, id)
  return (
    <article className="grid gap-6">
      {Scene && (
        <div className="guide-scene-scale grid place-items-center rounded-3xl bg-secondary p-4 md:p-6">
          <Scene {...sceneProps} />
        </div>
      )}
      <div className="grid gap-1">
        <p className={OVERLINE}>{g.sections[sectionOf(id)]}</p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{entry.title}</h2>
        <p className="text-base text-muted-foreground">{entry.summary}</p>
      </div>
      <div className="grid max-w-[62ch] gap-4">
        {entry.body.map(paragraph => <GuideParagraph key={paragraph} text={paragraph} />)}
      </div>
      <div className="grid grid-cols-2 gap-3 pt-2">
        {previous ? <PagerCard label={t.previous} title={g.entries[previous].title} onClick={() => onOpen(previous)} /> : <span />}
        {next && <PagerCard label={t.next} title={g.entries[next].title} align="end" onClick={() => onOpen(next)} />}
      </div>
    </article>
  )
}

export function GuidesPage({ onClose }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const g = useGuides(lang)
  const columns = useStore(s => s.kanbanColumns)
  const isDesktop = useIsDesktopLayout()
  const readerRef = useRef(null)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)

  const sceneProps = useMemo(() => ({ t, columns }), [t, columns])
  const sections = useMemo(() => filterGuideSections(GUIDE_SECTIONS, g.entries, query), [g, query])
  const activeId = openId ?? (isDesktop ? GUIDE_SECTIONS[0].entries[0] : null)

  const open = id => {
    setOpenId(id)
    readerRef.current?.scrollTo({ top: 0 })
  }

  const reading = Boolean(activeId)

  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex shrink-0 items-start gap-2 px-4 pt-6 pb-4 md:px-8 md:pt-8">
        {!isDesktop && reading && (
          <Button variant="ghost" size="icon" className="-ml-2 rounded-full" aria-label={t.back} onClick={() => setOpenId(null)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">{g.title}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{g.subtitle}</p>
        </div>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label={g.close} onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        {isDesktop && (
          <aside className="grid w-64 shrink-0 grid-cols-1 content-start gap-4 overflow-x-hidden overflow-y-auto px-5 pt-0.5 pb-6 shadow-[inset_-1px_0_0_var(--border)]">
            <GuideSearch value={query} onChange={setQuery} placeholder={t.guidesSearch} />
            <GuideRail sections={sections} g={g} activeId={activeId} onOpen={open} />
          </aside>
        )}

        <main ref={readerRef} className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto grid max-w-2xl gap-4 px-4 pb-10 md:px-10">
            {reading ? (
              <GuideArticle id={activeId} g={g} t={t} sceneProps={sceneProps} onOpen={open} />
            ) : (
              <>
                <GuideSearch value={query} onChange={setQuery} placeholder={t.guidesSearch} />
                <GuideIndex sections={sections} g={g} onOpen={open} />
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
