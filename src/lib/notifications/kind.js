const TAG_KINDS = [
  ['organiser-task', 'task'],
  ['organiser-focus', 'focus'],
]
const SOURCE_KINDS = { task: 'task', ai: 'assistant' }

export function notificationKind(entry) {
  const bySource = SOURCE_KINDS[entry?.source]
  if (bySource) return bySource
  const tag = entry?.tag ?? ''
  return TAG_KINDS.find(([prefix]) => tag.startsWith(prefix))?.[1] ?? 'general'
}
