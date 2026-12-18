import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

const OPEN_DELAY_MS = 400

function TooltipProvider(props) {
  return <TooltipPrimitive.Provider delay={OPEN_DELAY_MS} closeDelay={0} {...props} />
}

function Tip({ label, shortcut, side = "bottom", children }) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={8} className="z-[80]">
          <TooltipPrimitive.Popup
            className="flex origin-(--transform-origin) items-center gap-2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg transition-[opacity,transform] duration-(--dur-snappy) ease-(--spring-snappy) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <span>{label}</span>
            {shortcut && <kbd className="font-sans text-[11px] text-background/60">{shortcut}</kbd>}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

export { Tip, TooltipProvider }
