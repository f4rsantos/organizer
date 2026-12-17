import { describe, expect, it } from 'vitest'
import { navSlotLimit, splitNavOverflow } from '@/lib/navOverflow'

const tab = id => ({ id, label: id })
const TABS = ['tasks', 'kanban', 'grades', 'calendar', 'focus', 'notes', 'classes', 'settings'].map(tab)
const MORE = { id: '__more__', label: 'More' }

describe('navSlotLimit', () => {
  it('gives 5 slots beside a docked add button and 6 without', () => {
    expect(navSlotLimit({ docked: true, iconsOnly: false })).toBe(5)
    expect(navSlotLimit({ docked: false, iconsOnly: false })).toBe(6)
  })

  it('gives one more slot when labels are off', () => {
    expect(navSlotLimit({ docked: true, iconsOnly: true })).toBe(6)
  })
})

describe('splitNavOverflow', () => {
  it('leaves the bar alone when everything fits', () => {
    const five = TABS.slice(0, 5)
    expect(splitNavOverflow(five, 5, MORE)).toEqual(five)
  })

  it('keeps the first slots and puts the rest in a More folder that fills the last slot', () => {
    const out = splitNavOverflow(TABS, 5, MORE)
    expect(out.map(i => i.id)).toEqual(['tasks', 'kanban', 'grades', 'calendar', '__more__'])
    expect(out[4].isFolder).toBe(true)
    expect(out[4].items.map(i => i.id)).toEqual(['focus', 'notes', 'classes', 'settings'])
  })

  it('opens user folders that land in More, so no folder is nested in another', () => {
    const items = [...TABS.slice(0, 4), { id: 'f1', isFolder: true, items: [tab('habits'), tab('today')] }, tab('settings')]
    const out = splitNavOverflow(items, 4, MORE)
    expect(out[3].items.map(i => i.id)).toEqual(['calendar', 'habits', 'today', 'settings'])
  })
})
