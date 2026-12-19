import { plainGuideText } from './text'

function entryText(entry) {
  return [entry.title, entry.summary, ...(entry.body ?? []).map(plainGuideText)].join(' ').toLowerCase()
}

export function filterGuideSections(sections, entries, query) {
  const needle = (query ?? '').trim().toLowerCase()
  if (!needle) return sections
  return sections
    .map(section => ({
      ...section,
      entries: section.entries.filter(id => entries[id] && entryText(entries[id]).includes(needle)),
    }))
    .filter(section => section.entries.length > 0)
}

export function flatGuideIds(sections) {
  return sections.flatMap(section => section.entries)
}

export function adjacentGuides(sections, id) {
  const ids = flatGuideIds(sections)
  const index = ids.indexOf(id)
  return {
    previous: index > 0 ? ids[index - 1] : null,
    next: index >= 0 && index < ids.length - 1 ? ids[index + 1] : null,
  }
}
