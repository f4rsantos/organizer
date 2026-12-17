import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { ALL_VALUE, resolveMultiSelection } from '@/lib/multiSelectFilter'
import { cn } from '@/lib/utils'

export function MultiSelectFilter({ value, onValueChange, icon: Icon, label, className, children }) {
  const filtering = !(Array.isArray(value) ? value : [value]).includes(ALL_VALUE)
  return (
    <Select
      multiple
      value={value}
      onValueChange={next => onValueChange(resolveMultiSelection(value, next))}
    >
      <SelectTrigger
        className={cn(
          '!h-8 w-auto min-w-0 max-w-[45vw] gap-1.5 rounded-full border-transparent px-3 text-xs font-medium sm:max-w-none',
          filtering ? 'bg-accent text-accent-foreground' : 'bg-card',
          className,
        )}
      >
        {Icon && <Icon className={cn('h-3.5 w-3.5 shrink-0', filtering ? 'text-current' : 'text-muted-foreground')} />}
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
