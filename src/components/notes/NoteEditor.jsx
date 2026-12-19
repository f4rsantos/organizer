import { lazy, useEffect, useRef, useState } from 'react'
import { Star, CloudOff, Trash2, Archive, ArchiveRestore, Download, Upload, FileText, PenLine, ChevronLeft, ChevronRight, Folder, Share2, Users, CopyPlus, MoreHorizontal } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuSub, MenuSubTrigger, MenuTrigger } from '@/components/ui/menu'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { PillSwitch } from '@/components/common/PillSwitch'
import { ShareToTeamDialog } from '@/components/collab/ShareToTeamDialog'
import { useCollabActions } from '@/hooks/useCollabActions'
import { useSharedNoteSession } from '@/hooks/useSharedNoteSession'
import { useSharedNoteTitle } from '@/hooks/useSharedNoteTitle'
import { LazyBoundary } from '@/components/common/LazyBoundary'
import { NoteCanvas } from './NoteCanvas'
import { PaperPicker } from './PaperPicker'
import { exportNote } from '@/lib/notes/noteExport'
import { exportDrawing } from '@/lib/notes/canvasRender'
import { markdownToDoc, titleFromMarkdown } from '@/lib/notes/noteImport'
import { noteHasContent } from './notesUtils'

const RichNoteEditor = lazy(() => import('./editor/RichNoteEditor').then(m => ({ default: m.RichNoteEditor })))

const EXPORT_FORMATS = [
  { value: 'md', label: 'Markdown (.md)' },
  { value: 'txt', label: 'Plain text (.txt)' },
  { value: 'html', label: 'Web page (.html)' },
  { value: 'doc', label: 'Word (.doc)' },
  { value: 'pdf', label: 'PDF (print)' },
]

const DRAWING_EXPORT_FORMATS = [
  { value: 'png', label: 'Image (.png)' },
  { value: 'pdf', label: 'PDF (print)' },
]

function NoteKindToggle({ note, t, onChangeKind }) {
  if (noteHasContent(note)) {
    const Icon = note.kind === 'canvas' ? PenLine : FileText
    const label = note.kind === 'canvas' ? t.notesCanvas : t.notesText
    return (
      <span title={label} className="mr-1 flex h-7 w-7 items-center justify-center text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
      </span>
    )
  }
  return (
    <PillSwitch
      className="mr-1"
      optionClassName="px-2.5 py-1"
      options={[
        { value: 'text', title: t.notesText, label: <FileText className="h-3.5 w-3.5" /> },
        { value: 'canvas', title: t.notesCanvas, label: <PenLine className="h-3.5 w-3.5" /> },
      ]}
      value={note.kind === 'canvas' ? 'canvas' : 'text'}
      onChange={onChangeKind}
    />
  )
}

function NoteMenu({ note, t, shared, canShare, canDelete, onToggleFavorite, onToggleArchive, onToggleOfflineOnly, onShare, onSaveLocalCopy, onImport, onExport, onDelete }) {
  const formats = note.kind === 'canvas' ? DRAWING_EXPORT_FORMATS : EXPORT_FORMATS
  return (
    <Menu>
      <MenuTrigger render={
        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
          aria-label={t.moreActions} title={t.moreActions} />
      }>
        <MoreHorizontal className="h-4 w-4" />
      </MenuTrigger>
      <MenuContent className="w-60">
        {shared ? (
          <MenuItem icon={CopyPlus} onClick={onSaveLocalCopy}>{t.notesSaveLocalCopy}</MenuItem>
        ) : (
          <>
            <MenuCheckboxItem icon={Star} checked={Boolean(note.favorite)} onCheckedChange={onToggleFavorite}>{t.notesFavorite}</MenuCheckboxItem>
            {canShare && <MenuItem icon={Share2} onClick={onShare}>{t.collabShareNote}</MenuItem>}
            <MenuItem icon={note.archived ? ArchiveRestore : Archive} onClick={onToggleArchive}>
              {note.archived ? t.notesUnarchive : t.notesArchive}
            </MenuItem>
            <MenuCheckboxItem icon={CloudOff} checked={Boolean(note.offlineOnly)} onCheckedChange={onToggleOfflineOnly}>{t.notesOfflineOnlyOff}</MenuCheckboxItem>
          </>
        )}
        <MenuSeparator />
        {note.kind !== 'canvas' && !shared && <MenuItem icon={Upload} onClick={onImport}>{t.notesImport}</MenuItem>}
        <MenuSub>
          <MenuSubTrigger icon={Download}>{t.notesExport}</MenuSubTrigger>
          <MenuContent side="left" align="start" sideOffset={4} className="w-48">
            {formats.map(format => (
              <MenuItem key={format.value} onClick={() => onExport(format.value)}>{format.label}</MenuItem>
            ))}
          </MenuContent>
        </MenuSub>
        {canDelete && (
          <>
            <MenuSeparator />
            <MenuItem icon={Trash2} danger onClick={onDelete}>{t.notesDeleteNote}</MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  )
}

function NotePager({ position, hasPrev, hasNext, onPrev, onNext, t }) {
  if (!position?.total) return null
  return (
    <div className="hidden items-center gap-0.5 text-xs text-muted-foreground md:flex">
      <span className="mr-1 tabular-nums">{t.notesPosition(position.index, position.total)}</span>
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 rounded-full" disabled={!hasPrev}
        aria-label={t.previous} title={t.previous} onClick={onPrev}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 rounded-full" disabled={!hasNext}
        aria-label={t.next} title={t.next} onClick={onNext}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

function NoteTitleBlock({ value, placeholder, disabled, onChange, folderName, editedLabel, teamLabel }) {
  return (
    <div className="mb-4 space-y-1 pt-2">
      <input
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={placeholder}
        data-own-focus=""
        className="w-full bg-transparent text-3xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/40 disabled:opacity-60"
        onChange={e => onChange(e.target.value)}
      />
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
        {folderName && (
          <>
            <Folder className="h-3 w-3 shrink-0" />
            <span className="truncate">{folderName}</span>
            <span aria-hidden>·</span>
          </>
        )}
        <span>{editedLabel}</span>
        {teamLabel && (
          <span className="ml-1 flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
            <Users className="h-3 w-3" />
            {teamLabel}
          </span>
        )}
      </p>
    </div>
  )
}

export function NoteEditor({
  note, onDeleted, onReplaced, onPrev, onNext, hasPrev = false, hasNext = false,
  folderName = null, onBack = null, position = null,
}) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const updateNote = useStore(s => s.updateNote)
  const deleteNote = useStore(s => s.deleteNote)
  const toggleFavoriteNote = useStore(s => s.toggleFavoriteNote)
  const toggleOfflineOnlyNote = useStore(s => s.toggleOfflineOnlyNote)
  const archiveNote = useStore(s => s.archiveNote)
  const unarchiveNote = useStore(s => s.unarchiveNote)
  const shareNoteToTeam = useStore(s => s.shareNoteToTeam)
  const saveLocalCopyOfSharedNote = useStore(s => s.saveLocalCopyOfSharedNote)
  const { teams, getTeamName, canEditSharedContent, deleteSharedNote } = useCollabActions()
  const sharedMeta = note.sharedMeta?.remote ? note.sharedMeta : null
  const teamName = sharedMeta ? getTeamName(sharedMeta.teamId) : null
  const canEditShared = sharedMeta ? canEditSharedContent(sharedMeta.teamId) : true
  const collab = useSharedNoteSession(sharedMeta)
  const sharedTitle = useSharedNoteTitle(collab?.titleSource ?? null, note.title)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareTeamId, setShareTeamId] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editorRetry, setEditorRetry] = useState(0)
  const importRef = useRef(null)
  const touchStartRef = useRef(null)

  useEffect(() => {
    const onKeyDown = e => {
      if (e.altKey && e.key === 'ArrowLeft' && hasPrev) {
        e.preventDefault()
        onPrev?.()
      } else if (e.altKey && e.key === 'ArrowRight' && hasNext) {
        e.preventDefault()
        onNext?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hasPrev, hasNext, onPrev, onNext])

  const onHeaderTouchStart = e => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  const onHeaderTouchEnd = e => {
    if (!touchStartRef.current) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    touchStartRef.current = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0 && hasNext) onNext?.()
      else if (dx > 0 && hasPrev) onPrev?.()
    }
  }

  const handleShare = async () => {
    if (!shareTeamId) return
    setShareOpen(false)
    const shared = await shareNoteToTeam(note.id, shareTeamId)
    if (shared) onReplaced?.(`shared:${shared.teamId}:${shared.sharedNoteId}`)
  }

  const handleDelete = async () => {
    if (!sharedMeta) {
      deleteNote(note.id)
      onDeleted?.()
      return
    }
    const deleted = await deleteSharedNote({ teamId: sharedMeta.teamId, sharedNoteId: sharedMeta.sharedNoteId })
    if (deleted) onDeleted?.()
  }

  const exportCurrent = format => {
    if (note.kind !== 'canvas') return exportNote(note, format)
    const strokes = collab?.canvas ? collab.canvas.read() : note.strokes
    return exportDrawing({ ...note, strokes }, format)
  }

  const handleImport = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const source = await file.text()
    updateNote(note.id, {
      doc: markdownToDoc(source),
      body: source,
      title: note.title?.trim() ? note.title : titleFromMarkdown(source, file.name.replace(/\.[^.]+$/, '')),
    })
  }

  const titleBlock = (
    <NoteTitleBlock
      value={sharedMeta ? sharedTitle.title : note.title}
      placeholder={t.notesTitle}
      disabled={Boolean(sharedMeta) && (!collab || !canEditShared)}
      onChange={value => (sharedMeta ? sharedTitle.onTitleChange(value) : updateNote(note.id, { title: value }))}
      folderName={folderName}
      editedLabel={`${t.notesLastEdit} ${formatDistanceToNow(note.updatedAt, { addSuffix: true })}`}
      teamLabel={sharedMeta ? (teamName ?? t.collabShared) : null}
    />
  )

  return (
    <div className="flex h-full flex-col gap-3">
      <div
        className="flex items-center gap-2 select-none"
        onTouchStart={onHeaderTouchStart}
        onTouchEnd={onHeaderTouchEnd}
      >
        {onBack && (
          <Button type="button" variant="ghost" size="sm"
            className="-ml-2 h-8 gap-1 rounded-full px-2 text-sm text-muted-foreground hover:text-foreground"
            onClick={onBack}>
            <ChevronLeft className="h-4 w-4" />
            <span>{t.notes}</span>
          </Button>
        )}
        <NotePager position={position} hasPrev={hasPrev} hasNext={hasNext} onPrev={onPrev} onNext={onNext} t={t} />
        <div className="ml-auto flex items-center gap-1">
          {!sharedMeta && <NoteKindToggle note={note} t={t} onChangeKind={kind => updateNote(note.id, { kind })} />}
          {!sharedMeta && <PaperPicker paper={note.paper} t={t} onChange={paper => updateNote(note.id, { paper })} />}
          <NoteMenu
            note={note}
            t={t}
            shared={Boolean(sharedMeta)}
            canShare={teams.length > 0}
            canDelete={canEditShared}
            onToggleFavorite={() => toggleFavoriteNote(note.id)}
            onToggleArchive={() => (note.archived ? unarchiveNote(note.id) : archiveNote(note.id))}
            onToggleOfflineOnly={() => toggleOfflineOnlyNote(note.id)}
            onShare={() => setShareOpen(true)}
            onSaveLocalCopy={() => saveLocalCopyOfSharedNote(sharedMeta.teamId, sharedMeta.sharedNoteId)}
            onImport={() => importRef.current?.click()}
            onExport={exportCurrent}
            onDelete={() => setConfirmDelete(true)}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0">
        {note.kind === 'canvas'
          ? (
            <div className="flex h-full flex-col">
              {titleBlock}
              <div className="min-h-0 flex-1">
                <NoteCanvas note={note} collab={collab} editable={canEditShared} />
              </div>
            </div>
          )
          : (
            <LazyBoundary
              retryKey={editorRetry}
              onRetry={() => setEditorRetry(n => n + 1)}
              errorLabel={t.chunkLoadError}
              retryLabel={t.chunkRetry}
            >
              <RichNoteEditor note={note} collabPlugins={collab?.plugins ?? null} editable={canEditShared} lead={titleBlock} />
            </LazyBoundary>
          )}
      </div>

      <input ref={importRef} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="sr-only" tabIndex={-1} onChange={handleImport} />

      <ShareToTeamDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={t.collabShareNote}
        teams={teams}
        value={shareTeamId}
        onValueChange={setShareTeamId}
        onConfirm={handleShare}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t.notesDeleteConfirmTitle}
        description={sharedMeta ? t.notesDeleteSharedConfirmDesc : t.notesDeleteConfirmDesc}
        onConfirm={handleDelete}
      />
    </div>
  )
}
