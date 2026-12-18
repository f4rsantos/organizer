import { useState } from 'react'
import { ModelSlotCard } from './ModelSlotCard'
import { BudgetMeter } from './BudgetMeter'
import { ToolSupportWarningBanner } from './ToolSupportWarningBanner'
import { AiGeneralSettings } from './AiGeneralSettings'
import { AiPreferences } from './AiPreferences'
import { ProactiveModeToggle } from './ProactiveModeToggle'
import { SLOT_ORDER, isSlotFilled } from './aiSlotHelpers'
import { cn } from '@/lib/utils'

export function ConfiguredView({
  t, slots, providers, isNativeBuild,
  onSlotChange, onSlotClear,
  autoMode, onAutoModeChange, defaultSlot, onDefaultSlotChange, shortcut, onShortcutChange,
  customInstructions, onCustomInstructionsChange,
  proactiveMode, onProactiveModeChange,
}) {
  const [toolWarnings, setToolWarnings] = useState({})
  const connected = isSlotFilled(slots.medium)

  const handleToolSupportResult = slotName => result => {
    setToolWarnings(prev => ({ ...prev, [slotName]: Boolean(result?.warnMissingToolSupport) }))
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="grid min-w-0 items-start gap-4 md:grid-cols-[17.5rem_minmax(0,1fr)]">
        <div className="grid gap-3 rounded-3xl bg-card p-4">
          <div className="flex items-center gap-2 text-sm">
            <span className={cn('h-2 w-2 rounded-full', connected ? 'bg-primary' : 'bg-line-strong')} />
            <span className="font-medium">{connected ? t.aiConfigured : t.aiNotConnected}</span>
          </div>
          <BudgetMeter t={t} slots={slots} />
        </div>

        <section className="grid gap-2">
          <h3 className="px-1 text-sm font-semibold">{t.aiBehaviourTitle}</h3>
          <div className="divide-y divide-border rounded-3xl bg-card px-4">
        <AiGeneralSettings
          t={t}
          slots={slots}
          autoMode={autoMode}
          onAutoModeChange={onAutoModeChange}
          defaultSlot={defaultSlot}
          onDefaultSlotChange={onDefaultSlotChange}
          shortcut={shortcut}
          onShortcutChange={onShortcutChange}
        />

        <AiPreferences t={t} value={customInstructions} onChange={onCustomInstructionsChange} />

        <ProactiveModeToggle t={t} enabled={proactiveMode} onChange={onProactiveModeChange} />
          </div>
        </section>
      </div>

      <section className="grid min-w-0 gap-2">
        <h3 className="px-1 text-sm font-semibold">{t.aiModelSlots}</h3>
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-3">
          {SLOT_ORDER.map(slotName => (
            <div key={slotName} className="space-y-2 min-w-0">
              <ModelSlotCard t={t} slotName={slotName} slot={slots[slotName]} providers={providers}
                isNativeBuild={isNativeBuild} onChange={patch => onSlotChange(slotName, patch)}
                onClear={() => onSlotClear(slotName)}
                onToolSupportWarning={handleToolSupportResult(slotName)} />
              {toolWarnings[slotName] && <ToolSupportWarningBanner t={t} />}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
