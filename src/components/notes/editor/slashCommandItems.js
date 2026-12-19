import { Type, Heading1, Heading2, Heading3, List, ListOrdered, ListChecks, Quote, Code, Table, Minus } from 'lucide-react'

const TABLE_SIZE = { rows: 3, cols: 3, withHeaderRow: true }

export function buildSlashCommands(t) {
  return [
    { id: 'text', label: t.notesText, keywords: ['paragraph', 'p'], icon: Type, run: chain => chain.setParagraph() },
    { id: 'h1', label: t.notesHeading1, keywords: ['h1', '#', 'title'], icon: Heading1, run: chain => chain.setHeading({ level: 1 }) },
    { id: 'h2', label: t.notesHeading2, keywords: ['h2', '##'], icon: Heading2, run: chain => chain.setHeading({ level: 2 }) },
    { id: 'h3', label: t.notesHeading3, keywords: ['h3', '###'], icon: Heading3, run: chain => chain.setHeading({ level: 3 }) },
    { id: 'bullet', label: t.notesBulletList, keywords: ['ul', '-', '*'], icon: List, run: chain => chain.toggleBulletList() },
    { id: 'ordered', label: t.notesOrderedList, keywords: ['ol', '1.'], icon: ListOrdered, run: chain => chain.toggleOrderedList() },
    { id: 'todo', label: t.notesTaskList, keywords: ['todo', 'task', '[]'], icon: ListChecks, run: chain => chain.toggleTaskList() },
    { id: 'quote', label: t.notesQuote, keywords: ['>', 'blockquote'], icon: Quote, run: chain => chain.toggleBlockquote() },
    { id: 'code', label: t.notesCodeBlock, keywords: ['```', 'pre'], icon: Code, run: chain => chain.toggleCodeBlock() },
    { id: 'table', label: t.notesInsertTable, keywords: ['table', 'grid'], icon: Table, run: chain => chain.insertTable(TABLE_SIZE) },
    { id: 'divider', label: t.notesDivider, keywords: ['hr', '---', 'line'], icon: Minus, run: chain => chain.setHorizontalRule() },
  ]
}
