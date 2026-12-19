import { Collapsible } from '@base-ui/react/collapsible'

export function Collapse({ open, className, children }) {
  return (
    <Collapsible.Root open={open} render={<div />}>
      <Collapsible.Panel
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-(--dur-liquid) ease-(--spring-liquid) data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-(--dur-snappy) data-ending-style:ease-(--spring-snappy) data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none">
        <div className={className}>{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
