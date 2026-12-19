import {
  BookOpen, Bell, CalendarDays, CalendarRange, Database, GraduationCap, LayoutGrid, ListChecks,
  PanelBottom, SlidersHorizontal, SquareKanban, Timer, TreePalm,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const SECTION_ICONS = {
  semester: CalendarRange,
  classes: BookOpen,
  holidays: TreePalm,
  grades: GraduationCap,
  tasks: ListChecks,
  kanban: SquareKanban,
  calendar: CalendarDays,
  focus: Timer,
  notifications: Bell,
  general: SlidersHorizontal,
  navbar: PanelBottom,
  data: Database,
  apps: LayoutGrid,
}

export function SectionIcon({ section, className }) {
  const Icon = SECTION_ICONS[section]
  if (!Icon) return null
  return <Icon className={cn('h-[18px] w-[18px] shrink-0 text-muted-foreground', className)} />
}
