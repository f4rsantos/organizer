import { describe, it, expect } from 'vitest'
import { notificationKind } from '../../../src/lib/notifications/kind'

describe('notificationKind', () => {
  it('reads task reminders from their source or their tag', () => {
    expect(notificationKind({ source: 'task' })).toBe('task')
    expect(notificationKind({ tag: 'organiser-task-due-abc' })).toBe('task')
  })

  it('recognises focus alerts and assistant messages', () => {
    expect(notificationKind({ tag: 'organiser-focus-alert' })).toBe('focus')
    expect(notificationKind({ source: 'ai' })).toBe('assistant')
  })

  it('falls back to a general notification for anything else', () => {
    expect(notificationKind({ tag: 'something-new' })).toBe('general')
    expect(notificationKind({})).toBe('general')
  })
})
