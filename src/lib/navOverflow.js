const SLOTS_BESIDE_DOCK = 5
const SLOTS_WITHOUT_DOCK = 6
const EXTRA_SLOT_ICONS_ONLY = 1

export function navSlotLimit({ docked, iconsOnly }) {
  const base = docked ? SLOTS_BESIDE_DOCK : SLOTS_WITHOUT_DOCK
  return iconsOnly ? base + EXTRA_SLOT_ICONS_ONLY : base
}

export function splitNavOverflow(items, limit, more) {
  if (items.length <= limit) return items
  const kept = items.slice(0, limit - 1)
  const overflow = items.slice(limit - 1).flatMap(item => (item.isFolder ? item.items : [item]))
  return [...kept, { ...more, isFolder: true, items: overflow }]
}
