export const SIDE_ITEM_CLASS = 'group/side relative flex h-10 min-w-0 shrink-0 items-center gap-3 overflow-hidden rounded-2xl px-3 text-left text-sm font-medium transition-[color,background-color,margin] duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:transition-none'

export const SIDE_ICON_CLASS = 'h-5 w-5 shrink-0 transition-transform duration-(--dur-spring) ease-(--spring-liquid) group-data-[open=false]/sidebar:scale-85 motion-reduce:transition-none'

export const SIDE_IDLE_CLASS = 'text-muted-foreground hover:bg-card hover:text-foreground group-data-[open=false]/sidebar:bg-transparent group-data-[open=false]/sidebar:not-hover:text-muted-foreground/40'

export const SIDE_LABEL_CLASS = 'truncate transition-[opacity,translate,filter] duration-(--dur-spring) ease-(--spring) group-data-[open=false]/sidebar:-translate-x-2 group-data-[open=false]/sidebar:opacity-0 group-data-[open=false]/sidebar:blur-xs motion-reduce:transition-none'
