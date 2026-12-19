const MAX_QUERY_LENGTH = 24
const LABEL_PREFIX_SCORE = 3
const KEYWORD_PREFIX_SCORE = 2
const SUBSTRING_SCORE = 1

export function findSlashQuery(textBefore) {
  const slash = textBefore.lastIndexOf('/')
  if (slash === -1) return null
  const previous = textBefore[slash - 1]
  if (previous && !/\s/.test(previous)) return null
  const query = textBefore.slice(slash + 1)
  if (/\s/.test(query) || query.length > MAX_QUERY_LENGTH) return null
  return { length: query.length + 1, query }
}

function scoreCommand(command, query) {
  const label = command.label.toLowerCase()
  if (label.startsWith(query)) return LABEL_PREFIX_SCORE
  const keywords = (command.keywords ?? []).map(word => word.toLowerCase())
  if (keywords.some(word => word.startsWith(query))) return KEYWORD_PREFIX_SCORE
  if (label.includes(query)) return SUBSTRING_SCORE
  return 0
}

export function rankSlashCommands(commands, query) {
  const needle = query.trim().toLowerCase()
  if (!needle) return commands
  return commands
    .map((command, index) => ({ command, index, score: scoreCommand(command, needle) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(entry => entry.command)
}
