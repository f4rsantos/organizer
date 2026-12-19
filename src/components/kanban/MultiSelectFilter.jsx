import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { ALL_VALUE, resolveMultiSelection } from '@/lib/multiSelectFilter'
import { cn } from '@/lib/utils'

export function MultiSelectFilter({ value, onValueChange, name, label, className, children }) {
  const filtering = !(Array.isArray(value) ? value : [value]).includes(ALL_VALUE)
  return (
    <Select
      multiple
      value={value}
      onValueChange={next => onValueChange(resolveMultiSelection(value, next))}
    >
      <SelectTrigger
        className={cn(
          '!h-9 w-auto min-w-0 max-w-[60vw] gap-1.5 rounded-full px-3.5 text-sm font-medium sm:max-w-none',
          filtering ? 'border-transparent bg-accent text-accent-foreground' : 'border-border bg-transparent',
          className,
        )}
      >
        <span className={cn('shrink-0', filtering ? 'text-current opacity-70' : 'text-muted-foreground')}>{name}</span>
        <span className="truncate">{label}</span>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>{children}</SelectContent>
    </Select>
  )
}

export function MultiSelectItem(props) {
  return <SelectItem {...props} />
}

export { ALL_VALUE }
