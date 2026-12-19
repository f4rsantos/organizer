import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { CheckIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Menu(props) {
  return <MenuPrimitive.Root data-slot="menu" {...props} />
}

function MenuTrigger(props) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />
}

function MenuContent({ className, align = "end", side = "bottom", sideOffset = 6, ...props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner className="isolate z-50" align={align} side={side} sideOffset={sideOffset}>
        <MenuPrimitive.Popup
          data-slot="menu-content"
          className={cn(
            "min-w-48 origin-(--transform-origin) rounded-2xl bg-popover p-1 text-sm text-popover-foreground shadow-xl ring-1 ring-foreground/5 outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-90 data-open:duration-(--dur-spring) data-open:ease-(--spring) data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:duration-100",
            className,
          )}
          {...props} />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function MenuItem({ className, danger = false, icon: Icon, children, ...props }) {
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      className={cn(
        "flex min-h-10 cursor-default items-center gap-3 rounded-xl px-3 outline-none select-none data-highlighted:bg-secondary data-disabled:pointer-events-none data-disabled:opacity-45",
        danger && "text-destructive",
        className,
      )}
      {...props}>
      {Icon && <Icon className={cn("h-4 w-4 shrink-0", danger ? "text-current" : "text-muted-foreground")} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </MenuPrimitive.Item>
  )
}

function MenuCheckboxItem({ className, children, dot, icon: Icon, ...props }) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menu-checkbox-item"
      className={cn(
        "flex min-h-10 cursor-default items-center gap-3 rounded-xl px-3 outline-none select-none data-highlighted:bg-secondary",
        className,
      )}
      {...props}>
      {dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} />}
      {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <MenuPrimitive.CheckboxItemIndicator className="text-primary">
        <CheckIcon className="h-4 w-4" />
      </MenuPrimitive.CheckboxItemIndicator>
    </MenuPrimitive.CheckboxItem>
  )
}

function MenuSub(props) {
  return <MenuPrimitive.SubmenuRoot {...props} />
}

function MenuSubTrigger({ className, icon: Icon, children, ...props }) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="menu-sub-trigger"
      className={cn(
        "flex min-h-10 cursor-default items-center gap-3 rounded-xl px-3 outline-none select-none data-highlighted:bg-secondary data-popup-open:bg-secondary",
        className,
      )}
      {...props}>
      {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function MenuSeparator({ className, ...props }) {
  return <MenuPrimitive.Separator className={cn("mx-2 my-1 h-px bg-border", className)} {...props} />
}

export { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuSub, MenuSubTrigger, MenuTrigger }
