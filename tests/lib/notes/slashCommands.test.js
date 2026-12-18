import { describe, it, expect } from 'vitest'
import { findSlashQuery, rankSlashCommands } from '../../../src/lib/notes/slashCommands'

const COMMANDS = [
  { id: 'text', label: 'Text', keywords: ['paragraph'] },
  { id: 'h1', label: 'Heading 1', keywords: ['title', 'h1'] },
  { id: 'bullet', label: 'Bulleted list', keywords: ['ul'] },
  { id: 'table', label: 'Table', keywords: ['grid'] },
  { id: 'todo', label: 'Checklist', keywords: ['todo', 'task'] },
]

describe('findSlashQuery', () => {
  it('opens on a slash at the start of a line or after a space', () => {
    expect(findSlashQuery('/')).toEqual({ length: 1, query: '' })
    expect(findSlashQuery('notes /tab')).toEqual({ length: 4, query: 'tab' })
  })

  it('ignores slashes inside words, dates and urls', () => {
    expect(findSlashQuery('and/or')).toBeNull()
    expect(findSlashQuery('12/05')).toBeNull()
    expect(findSlashQuery('see https://x.com/a')).toBeNull()
  })

  it('closes once a space is typed after the command', () => {
    expect(findSlashQuery('/table ')).toBeNull()
  })
})

describe('rankSlashCommands', () => {
  it('keeps the full list in order for an empty query', () => {
    expect(rankSlashCommands(COMMANDS, '').map(c => c.id)).toEqual(['text', 'h1', 'bullet', 'table', 'todo'])
  })

  it('ranks label prefixes above keyword hits above substrings, case-insensitively', () => {
    expect(rankSlashCommands(COMMANDS, 'T').map(c => c.id)).toEqual(['text', 'table', 'h1', 'todo', 'bullet'])
  })

  it('finds a command by keyword alone and drops what does not match', () => {
    expect(rankSlashCommands(COMMANDS, 'todo').map(c => c.id)).toEqual(['todo'])
    expect(rankSlashCommands(COMMANDS, 'zzz')).toEqual([])
  })
})
