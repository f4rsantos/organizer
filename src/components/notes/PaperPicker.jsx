import { Grid3x3, Rows3, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { PillSwitch } from '@/components/common/PillSwitch'
import { cn } from '@/lib/utils'
import { normalizePaper } from '@/lib/notes/paper'

const PATTERN_ICONS = { none: Square, lines: Rows3, grid: Grid3x3 }

export function PaperPicker({ paper, t, onChange }) {
  const current = normalizePaper(paper)
  const Icon = PATTERN_ICONS[current.pattern]

  return (
    <Popover>
      <PopoverTrigger render={
        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
          title={t.notesPaper} aria-label={t.notesPaper} />
      }>
        <Icon className={cn('h-4 w-4', current.pattern !== 'none' && 'text-primary')} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-2 p-2.5">
        <p className="text-[11px] font-medium text-muted-foreground">{t.notesPaper}</p>
        <PillSwitch
          optionClassName="flex-1 px-2 py-1 text-xs"
          options={[
            { value: 'none', label: t.paperNone },
            { value: 'lines', label: t.paperLines },
            { value: 'grid', label: t.paperGrid },
          ]}
          value={current.pattern}
          onChange={pattern => onChange({ ...current, pattern })}
        />
        {current.pattern !== 'none' && (
          <PillSwitch
            optionClassName="flex-1 px-2 py-1 text-xs"
            options={[
              { value: 'solid', label: t.paperSolid },
              { value: 'dashed', label: t.paperDashed },
              { value: 'dotted', label: t.paperDotted },
            ]}
            value={current.style}
            onChange={style => onChange({ ...current, style })}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}
