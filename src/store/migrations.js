import { differenceInCalendarWeeks, isValid, parseISO } from 'date-fns'
import { nanoid } from '../lib/ids'
import { EISENHOWER_DISMISSED } from '../lib/taskUtils'
import { normalizeNotificationSettings } from '../lib/notifications/settings'
import { withAggregateId } from '../components/focus/pomodoro/utils'
import { normalizePaper } from '../lib/notes/paper'
import { normalizeBreakActivitySettings } from '../lib/breakActivity/breakSettings'
import { normalizeBreakSudoku } from '../lib/breakActivity/sudoku'
import { normalizeLessons } from '../lib/classes/lessons'
import { normalizeClassesSettings } from '../lib/classes/classesSettings'
import { normalizeTodaySettings } from '../lib/today/todaySettings'

export const CURRENT_VERSION = 10
export const FREE_BOARD_ID = '__free__'
export const NAV_ADD_ID = '__add__'
export const DEFAULT_TAB_ORDER = ['tasks', 'kanban', 'grades', 'calendar', 'focus', 'settings']
export const APP_TAB_IDS = ['notes', 'eisenhower', 'habits', 'today', 'classesPanel', 'weeklyReview', 'quietMode', 'aiAssistant']
export const NAV_VISIBILITY_MODES = ['both', 'none', 'desktop', 'mobile']
export const STANDBY_PANES = ['wheel', 'wheel-time', 'calendar', 'focus', 'kanban', 'tasks-by-category']

const MIGRATIONS = [
  { toVersion: 2, migrate: migrateV2UnifyTasks },
  { toVersion: 3, migrate: migrateV3SemesterMode },
  { toVersion: 4, migrate: migrateV4Events },
  { toVersion: 5, migrate: migrateV5NavbarStandbyApps },
  { toVersion: 6, migrate: migrateV6QuickAction },
  { toVersion: 7, migrate: migrateV7GoalsToHabits },
  { toVersion: 8, migrate: migrateV8UnifyNotifications },
  { toVersion: 9, migrate: migrateV9PrivateSyncDoc },
  { toVersion: 10, migrate: migrateV10DatedPomodoroTotals },
]

export function migrateState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: null, status: 'invalid' }
  }
  let state = { ...raw }
  if (!Number.isFinite(state.version)) state.version = 1
  if (state.version > CURRENT_VERSION) return { state, status: 'newer' }
  const startVersion = state.version
  for (const { toVersion, migrate } of MIGRATIONS) {
    if (state.version < toVersion) state = { ...migrate(state), version: toVersion }
  }
  return { state, status: state.version > startVersion ? 'migrated' : 'ok' }
}

function migrateV10DatedPomodoroTotals(state) {
  return state
}

function migrateV2UnifyTasks(state) {
  const tasks = (Array.isArray(state.tasks) ? state.tasks : []).map(taskWithViews)
  const byId = new Map(tasks.map(t => [t.id, t]))
  const orphans = []
  const kanban = {}
  for (const [boardId, board] of Object.entries(state.kanban ?? {})) {
    for (const card of board?.cards ?? []) {
      const target = card?.sourceTaskId ? byId.get(card.sourceTaskId) : null
      if (target) mergeCardIntoTask(target, card)
      else if (card) orphans.push(cardToTask(card, boardId, state.semesters))
    }
    kanban[boardId] = { columns: board?.columns ?? [] }
  }
  return { ...state, tasks: [...tasks, ...orphans], kanban }
}

function taskWithViews(task) {
  const { showOnCalendar, ...rest } = task
  return {
    ...rest,
    views: { list: true, kanban: false, calendar: showOnCalendar !== false },
    kanban: null,
  }
}

function mergeCardIntoTask(task, card) {
  task.views = { ...task.views, kanban: true }
  task.kanban = kanbanBlockFromCard(card)
}

function cardToTask(card, boardId, semesters) {
  const semesterId = boardId === FREE_BOARD_ID ? null : boardId
  const semester = (semesters ?? []).find(s => s.id === semesterId)
  const week = weekFromDueDate(card.dueDate, semester)
  return {
    id: card.id ?? nanoid(),
    semesterId,
    title: card.title ?? '',
    classId: card.classId ?? null,
    priority: card.priority ?? null,
    dueDate: card.dueDate ?? null,
    weekStart: week,
    weekEnd: week,
    done: false,
    views: { list: false, kanban: true, calendar: false },
    kanban: kanbanBlockFromCard(card),
    sharedRef: card.sharedRef ?? null,
    ...(card.sharedTaskId ? { sharedTaskId: card.sharedTaskId } : {}),
  }
}

function kanbanBlockFromCard(card) {
  return {
    columnId: card.columnId ?? null,
    order: Number.isFinite(card.order) ? card.order : 0,
    checklist: normalizeChecklist(card.checklist),
  }
}

function normalizeChecklist(checklist) {
  return (Array.isArray(checklist) ? checklist : []).map(item => ({
    id: item?.id ?? nanoid(),
    text: item?.text ?? '',
    done: Boolean(item?.done),
  }))
}

function weekFromDueDate(dueDate, semester) {
  if (!dueDate || !semester?.startDate) return 1
  const due = parseISO(dueDate)
  const start = parseISO(semester.startDate)
  if (!isValid(due) || !isValid(start)) return 1
  return Math.max(1, differenceInCalendarWeeks(due, start, { weekStartsOn: 1 }) + 1)
}

function migrateV3SemesterMode(state) {
  const settings = { ...(state.settings ?? {}) }
  if (settings.semesterMode !== 'none') settings.semesterMode = 'semesters'
  return { ...state, settings }
}

function migrateV4Events(state) {
  return { ...state, events: Array.isArray(state.events) ? state.events : [] }
}

function normalizeEvent(event) {
  if (!event || typeof event !== 'object') return null
  if (typeof event.date !== 'string' && typeof event.startDate !== 'string') return null
  return {
    id: event.id ?? nanoid(),
    semesterId: typeof event.semesterId === 'string' ? event.semesterId : null,
    title: typeof event.title === 'string' ? event.title : '',
    date: typeof event.date === 'string' ? event.date : null,
    startDate: typeof event.startDate === 'string' ? event.startDate : null,
    endDate: typeof event.endDate === 'string' ? event.endDate : null,
    color: typeof event.color === 'string' ? event.color : null,
    allDay: event.allDay !== false,
    note: typeof event.note === 'string' ? event.note : '',
    startTime: typeof event.startTime === 'string' ? event.startTime : null,
    endTime: typeof event.endTime === 'string' ? event.endTime : null,
    updatedAt: Number.isFinite(event.updatedAt) ? event.updatedAt : 0,
    googleEventId: typeof event.googleEventId === 'string' ? event.googleEventId : null,
    syncToGoogle: Boolean(event.syncToGoogle),
    recurrence: normalizeRecurrence(event.recurrence),
    importId: typeof event.importId === 'string' ? event.importId : null,
  }
}

function defaultNavbar() {
  return { order: [...DEFAULT_TAB_ORDER], visibility: {}, folders: [], showAddButton: false, labelMode: 'both', mobilePosition: 'bottom', addAction: 'task', addButtonLabel: '', customNames: {} }
}

function migrateV5NavbarStandbyApps(state) {
  const settings = { ...(state.settings ?? {}) }
  if (!settings.navbar || typeof settings.navbar !== 'object') settings.navbar = defaultNavbar()
  if (!settings.standby || typeof settings.standby !== 'object') settings.standby = defaultStandby()
  if (!settings.apps || typeof settings.apps !== 'object') {
    settings.apps = { collab: settings.collabEnabled === true, notes: false }
  }
  return { ...state, settings, notes: Array.isArray(state.notes) ? state.notes : [] }
}

function migrateV6QuickAction(state) {
  const settings = { ...(state.settings ?? {}) }
  const apps = { ...(settings.apps ?? {}) }

  if ('quickAdd' in apps) { apps.quickAction = apps.quickAdd; delete apps.quickAdd }
  if ('quickAddTripleTap' in apps) { apps.quickActionTripleTap = apps.quickAddTripleTap; delete apps.quickAddTripleTap }
  if ('quickAddShortcut' in apps) { apps.quickActionShortcut = apps.quickAddShortcut; delete apps.quickAddShortcut }
  if ('quickAddNavbarShortcut' in apps) { apps.quickActionNavbarShortcut = apps.quickAddNavbarShortcut; delete apps.quickAddNavbarShortcut }
  settings.apps = apps

  if (settings.navbar?.addAction === 'quickadd') {
    settings.navbar = { ...settings.navbar, addAction: 'quickaction' }
  }

  return { ...state, settings }
}

function migrateV7GoalsToHabits(state) {
  const next = { ...state }
  if (Array.isArray(state.goals) && !Array.isArray(state.habits)) {
    next.habits = state.goals
  }
  delete next.goals

  const settings = { ...(state.settings ?? {}) }
  const apps = { ...(settings.apps ?? {}) }
  if ('goals' in apps && !('habits' in apps)) apps.habits = apps.goals
  delete apps.goals
  settings.apps = apps
  next.settings = settings

  return next
}

function migrateV9PrivateSyncDoc(state) {
  return state
}

function migrateV8UnifyNotifications(state) {
  const settings = { ...(state.settings ?? {}) }
  const focusAlertMode = settings.focusAlertMode ?? (settings.vibrateOnPageFocus ? 'vibration' : 'none')
  const taskAlertMode = settings.taskAlertMode ?? (settings.taskAlertsEnabled ? 'in-app' : 'none')

  const intrusiveness = 'toast'
  const vibrate = focusAlertMode === 'vibration' || focusAlertMode === 'both'
  const sound = focusAlertMode === 'notification' || focusAlertMode === 'both'
    || taskAlertMode === 'notification' || taskAlertMode === 'both'
  const browserPush = sound
  const enabled = focusAlertMode !== 'none' || taskAlertMode !== 'none'

  if (!settings.notifications || typeof settings.notifications !== 'object') {
    settings.notifications = { enabled, intrusiveness, vibrate, sound, browserPush, bellVisibility: 'hideEmpty' }
  }

  const focus = { ...(settings.focus ?? {}) }
  if (typeof focus.alertsEnabled !== 'boolean') focus.alertsEnabled = focusAlertMode !== 'none'
  settings.focus = focus

  if (typeof settings.taskAlertsEnabled !== 'boolean' || taskAlertMode !== 'none') {
    settings.taskAlertsEnabled = taskAlertMode !== 'none'
  }
  settings.taskAlertsInApp = taskAlertMode === 'in-app' || taskAlertMode === 'both'

  delete settings.focusAlertMode
  delete settings.taskAlertMode
  delete settings.vibrateOnPageFocus

  return { ...state, settings }
}

export function plaintextToDoc(text) {
  const paragraphs = String(text).split(/\n{2,}/)
  return {
    type: 'doc',
    content: paragraphs.map(block => {
      const trimmed = block.replace(/\n/g, ' ').trim()
      return trimmed
        ? { type: 'paragraph', content: [{ type: 'text', text: trimmed }] }
        : { type: 'paragraph' }
    }),
  }
}

function normalizeNavbar(navbar) {
  const n = navbar && typeof navbar === 'object' ? navbar : {}
  const known = new Set([...DEFAULT_TAB_ORDER, NAV_ADD_ID, ...APP_TAB_IDS])
  const rawFolders = Array.isArray(n.folders) ? n.folders : []
  const folderIds = new Set(rawFolders.map(f => (f && typeof f.id === 'string' ? f.id : null)).filter(Boolean))
  const knownWithFolders = new Set([...known, ...folderIds])
  const order = (Array.isArray(n.order) ? n.order : []).filter(id => knownWithFolders.has(id))
  for (const id of DEFAULT_TAB_ORDER) if (!order.includes(id)) order.push(id)
  const legacyHidden = (Array.isArray(n.hidden) ? n.hidden : []).filter(id => known.has(id))
  const rawVis = n.visibility && typeof n.visibility === 'object' ? n.visibility : null
  const visibility = {}
  if (rawVis) {
    for (const [id, v] of Object.entries(rawVis)) {
      if (knownWithFolders.has(id) && NAV_VISIBILITY_MODES.includes(v) && v !== 'both') visibility[id] = v
    }
  } else {
    for (const id of legacyHidden) visibility[id] = 'none'
  }
  const labelMode = ['both', 'icons', 'names'].includes(n.labelMode) ? n.labelMode : 'both'
  const mobilePosition = ['bottom', 'side'].includes(n.mobilePosition) ? n.mobilePosition : 'bottom'
  const addAction = ['task', 'kanban', 'event', 'note', 'quickaction', 'picker'].includes(n.addAction) ? n.addAction : 'task'
  const addButtonLabel = typeof n.addButtonLabel === 'string' ? n.addButtonLabel : ''
  const customNames = n.customNames && typeof n.customNames === 'object' ? n.customNames : {}
  const knownFolderIcons = ['more', 'folder', 'folderOpen', 'star', 'heart', 'bookmark', 'grid']
  const folders = rawFolders
    .map(f => (f && typeof f === 'object' ? {
      id: typeof f.id === 'string' ? f.id : nanoid(),
      label: typeof f.label === 'string' ? f.label : 'Folder',
      icon: knownFolderIcons.includes(f.icon) ? f.icon : 'folder',
      children: (Array.isArray(f.children) ? f.children : []).filter(id => known.has(id)),
    } : null))
    .filter(Boolean)
  const nativeGlass = n.nativeGlass !== false
  return { order, visibility, showAddButton: Boolean(n.showAddButton), labelMode, mobilePosition, addAction, addButtonLabel, customNames, folders, nativeGlass }
}

function defaultStandby() {
  return { enabled: false, panelCount: 3, panes: ['wheel-time', 'calendar', 'tasks-by-category'] }
}

function normalizeStandby(standby) {
  const s = standby && typeof standby === 'object' ? standby : {}
  const remap = v => (v === 'kanban-simplified' ? 'kanban' : v)
  const pane = (val, fallback) => STANDBY_PANES.includes(remap(val)) ? remap(val) : fallback
  const paneEntry = (p, fallback) => {
    if (Array.isArray(p)) {
      const valid = p.map(x => remap(x)).filter(x => STANDBY_PANES.includes(x)).slice(0, 2)
      if (valid.length >= 2) return valid
      return valid[0] ?? fallback
    }
    return pane(p, fallback)
  }
  let panes = Array.isArray(s.panes)
    ? s.panes.map(p => paneEntry(p, 'wheel-time'))
    : [pane(s.left, 'wheel-time'), pane(s.center, 'calendar'), pane(s.right, 'tasks-by-category')]
  while (panes.length < 3) panes.push('wheel-time')
  panes = panes.slice(0, 3)
  const panelCount = [1, 2, 3].includes(s.panelCount) ? s.panelCount : 3
  return { enabled: Boolean(s.enabled), panelCount, panes }
}

function normalizeApps(apps, settings) {
  const a = apps && typeof apps === 'object' ? apps : {}
  return {
    ...a,
    collab: a.collab === true || settings.collabEnabled === true,
    notes: a.notes === true,
    eisenhower: a.eisenhower === true,
    googleCalendar: a.googleCalendar === true,
    habits: a.habits === true,
    aiAssistant: a.aiAssistant === true,
    quickAction: a.quickAction !== false,
    quickActionTripleTap: Boolean(a.quickActionTripleTap),
    quickActionShortcut: a.quickActionShortcut !== undefined ? a.quickActionShortcut : undefined,
    quickActionNavbarShortcut: a.quickActionNavbarShortcut !== undefined ? a.quickActionNavbarShortcut : undefined,
  }
}

function noteDoc(note) {
  if (note.doc && typeof note.doc === 'object') return note.doc
  const body = typeof note.body === 'string' ? note.body : ''
  return body.trim() ? plaintextToDoc(body) : null
}

function normalizeNote(note) {
  if (!note || typeof note !== 'object') return null
  const kind = ['canvas', 'text'].includes(note.kind) ? note.kind : 'text'
  return {
    id: note.id ?? nanoid(),
    title: typeof note.title === 'string' ? note.title : '',
    kind,
    body: typeof note.body === 'string' ? note.body : '',
    doc: noteDoc(note),
    strokes: Array.isArray(note.strokes) ? note.strokes : [],
    paper: normalizePaper(note.paper),
    favorite: Boolean(note.favorite),
    archived: Boolean(note.archived),
    archivedAt: Number.isFinite(note.archivedAt) ? note.archivedAt : null,
    folderId: typeof note.folderId === 'string' ? note.folderId : null,
    linkedEventKey: typeof note.linkedEventKey === 'string' ? note.linkedEventKey : null,
    offlineOnly: Boolean(note.offlineOnly),
    order: Number.isFinite(note.order) ? note.order : 0,
    createdAt: Number.isFinite(note.createdAt) ? note.createdAt : Date.now(),
    updatedAt: Number.isFinite(note.updatedAt) ? note.updatedAt : Date.now(),
  }
}

function normalizeNoteFolder(folder) {
  if (!folder || typeof folder !== 'object') return null
  return {
    id: folder.id ?? nanoid(),
    name: typeof folder.name === 'string' ? folder.name : 'Folder',
    parentId: typeof folder.parentId === 'string' ? folder.parentId : null,
    order: Number.isFinite(folder.order) ? folder.order : 0,
  }
}

function getDefaultFocusSettings() {
  return {
    useInterval: true,
    intervalMins: 25,
    intervalBreakMins: 5,
    useScheduled: false,
    scheduledBreakMins: 5,
    scheduledTimes: [],
    useTimer: false,
    timerMins: 25,
    focusLabel: '',
    breakLabel: '',
    alertsEnabled: true,
  }
}

function getDefaultPomodoroSettings() {
  return {
    enabled: false,
    resetPeriod: 'week',
    trackStats: false,
    showAbandoned: true,
    showPeriodStats: true,
    showOverlay: false,
    requireFocusOnScreen: true,
  }
}

function getDefaultFocusSync() {
  return {
    status: 'paused',
    phase: 'focus',
    startedAt: null,
    totalElapsedBase: 0,
    cycleElapsedBase: 0,
    breakSecsLeftBase: 0,
    activeBreakSource: null,
    updatedAt: 0,
  }
}

function normalizeRecurrence(recurrence) {
  if (!recurrence || typeof recurrence !== 'object') return null
  if (!['daily', 'weekly', 'monthly'].includes(recurrence.freq)) return null
  return {
    freq: recurrence.freq,
    interval: Number.isFinite(recurrence.interval) ? Math.max(1, recurrence.interval) : 1,
    until: typeof recurrence.until === 'string' ? recurrence.until : null,
  }
}

function normalizeEisenhower(eisenhower) {
  if (eisenhower === EISENHOWER_DISMISSED) return EISENHOWER_DISMISSED
  if (!eisenhower || typeof eisenhower !== 'object') return null
  return { urgent: Boolean(eisenhower.urgent), important: Boolean(eisenhower.important) }
}

function normalizeTask(task) {
  if (!task || typeof task !== 'object') return null
  const views = task.views && typeof task.views === 'object' ? task.views : {}
  return {
    ...task,
    views: {
      list: views.list !== false,
      kanban: Boolean(views.kanban),
      calendar: views.calendar !== false,
    },
    kanban: task.kanban && typeof task.kanban === 'object'
      ? {
          columnId: task.kanban.columnId ?? null,
          order: Number.isFinite(task.kanban.order) ? task.kanban.order : 0,
          checklist: normalizeChecklist(task.kanban.checklist),
          checklistPreview: task.kanban.checklistPreview === true,
        }
      : null,
    recurrence: normalizeRecurrence(task.recurrence),
    recurrenceExceptions: task.recurrenceExceptions && typeof task.recurrenceExceptions === 'object'
      ? task.recurrenceExceptions
      : {},
    eisenhower: normalizeEisenhower(task.eisenhower),
  }
}

function normalizeReminderOffsets(offsets) {
  if (!Array.isArray(offsets)) return [0]
  const cleaned = offsets
    .map(o => (Number.isFinite(o) ? Math.trunc(o) : null))
    .filter(o => o !== null && o >= 0 && o <= 365)
  return [...new Set(cleaned)].sort((a, b) => b - a).slice(0, 8)
}

function normalizeHabit(habit) {
  if (!habit || typeof habit !== 'object') return null
  if (typeof habit.id !== 'string') return null
  const checkIns = habit.checkIns && typeof habit.checkIns === 'object' ? habit.checkIns : {}
  const normalizedCheckIns = {}
  for (const [key, value] of Object.entries(checkIns)) {
    if (!value || typeof value !== 'object') continue
    normalizedCheckIns[key] = {
      at: Number.isFinite(value.at) ? value.at : 0,
      note: typeof value.note === 'string' ? value.note : '',
    }
  }
  return {
    ...habit,
    title: typeof habit.title === 'string' ? habit.title : '',
    cadenceDays: [1, 2, 3, 7, 30, 'custom'].includes(habit.cadenceDays) ? habit.cadenceDays : 1,
    weekdays: [...new Set((Array.isArray(habit.weekdays) ? habit.weekdays : [])
      .filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b),
    requireNote: habit.requireNote === true,
    color: typeof habit.color === 'string' ? habit.color : null,
    tone: ['purpose', 'warm', 'upbeat', 'game', 'random', 'custom'].includes(habit.tone) ? habit.tone : 'warm',
    customMessage: typeof habit.customMessage === 'string' ? habit.customMessage : '',
    targetKind: ['endless', 'count', 'date'].includes(habit.targetKind) ? habit.targetKind : 'endless',
    targetCount: Number.isFinite(habit.targetCount) && habit.targetCount > 0 ? Math.trunc(habit.targetCount) : null,
    targetDate: typeof habit.targetDate === 'string' ? habit.targetDate : null,
    createdAt: Number.isFinite(habit.createdAt) ? habit.createdAt : Date.now(),
    checkIns: normalizedCheckIns,
  }
}

function normalizeSettings(settings) {
  const s = settings && typeof settings === 'object' ? settings : {}
  s.focus = { ...getDefaultFocusSettings(), ...(typeof s.focus === 'object' && s.focus ? s.focus : {}) }
  s.pomodoro = { ...getDefaultPomodoroSettings(), ...(typeof s.pomodoro === 'object' && s.pomodoro ? s.pomodoro : {}) }
  if (typeof s.kanbanChecklistPreviewMode !== 'string') {
    s.kanbanChecklistPreviewMode = s.kanbanShowChecklistInline ? 'all' : 'none'
  }
  if (!['none', 'all', 'card'].includes(s.kanbanChecklistPreviewMode)) {
    s.kanbanChecklistPreviewMode = 'none'
  }
  if (typeof s.kanbanAutoAddToFirstColumn !== 'boolean') s.kanbanAutoAddToFirstColumn = false
  if (!['list', 'mosaic'].includes(s.notesViewMode)) s.notesViewMode = 'list'
  if (typeof s.notesMathEnabled !== 'boolean') s.notesMathEnabled = false
  if (typeof s.notesCalendarLink !== 'boolean') s.notesCalendarLink = false
  if (s.calendarNowColor != null && typeof s.calendarNowColor !== 'string') s.calendarNowColor = null
  if (typeof s.speechInputEnabled !== 'boolean') s.speechInputEnabled = false
  if (typeof s.notesMathSolveEquations !== 'boolean') s.notesMathSolveEquations = true
  if (typeof s.notesMathSelectionGraph !== 'boolean') s.notesMathSelectionGraph = true
  if (typeof s.notesMathStepByStep !== 'boolean') s.notesMathStepByStep = true
  s.notifications = normalizeNotificationSettings(s.notifications)
  if (typeof s.focus.alertsEnabled !== 'boolean') s.focus.alertsEnabled = true
  if (typeof s.taskAlertsEnabled !== 'boolean') s.taskAlertsEnabled = false
  if (typeof s.taskAlertsInApp !== 'boolean') s.taskAlertsInApp = true
  delete s.focusAlertMode
  delete s.taskAlertMode
  delete s.vibrateOnPageFocus
  s.taskReminderOffsets = normalizeReminderOffsets(s.taskReminderOffsets)
  if (typeof s.taskReminderTime !== 'string' || !/^\d{2}:\d{2}$/.test(s.taskReminderTime)) {
    s.taskReminderTime = '09:00'
  }
  if (typeof s.widgetsEnabled !== 'boolean') s.widgetsEnabled = true
  if (typeof s.defaultTab !== 'string') s.defaultTab = 'last'
  if (typeof s.collabEnabled !== 'boolean') s.collabEnabled = false
  if (!['semesters', 'none'].includes(s.semesterMode)) s.semesterMode = 'semesters'
  s.navbar = normalizeNavbar(s.navbar)
  s.standby = normalizeStandby(s.standby)
  s.breakActivity = normalizeBreakActivitySettings(s.breakActivity)
  s.classesPanel = normalizeClassesSettings(s.classesPanel)
  s.todayBrief = normalizeTodaySettings(s.todayBrief)
  s.apps = normalizeApps(s.apps, s)
  return s
}

function normalizeFocusSync(focusSync) {
  const f = { ...getDefaultFocusSync(), ...(typeof focusSync === 'object' && focusSync ? focusSync : {}) }
  if (f.status !== 'started' && f.status !== 'paused') f.status = 'paused'
  if (f.phase !== 'break' && f.phase !== 'focus') f.phase = 'focus'
  if (!Number.isFinite(f.totalElapsedBase)) f.totalElapsedBase = 0
  if (!Number.isFinite(f.cycleElapsedBase)) f.cycleElapsedBase = 0
  if (!Number.isFinite(f.breakSecsLeftBase)) f.breakSecsLeftBase = 0
  if (!Number.isFinite(f.startedAt)) f.startedAt = null
  if (f.activeBreakSource !== 'interval' && f.activeBreakSource !== 'scheduled') {
    f.activeBreakSource = null
  }
  return f
}

export function normalizeState(state) {
  if (!state || typeof state !== 'object') return null

  if (!Number.isFinite(state.version)) state.version = 1
  if (typeof state.theme !== 'string') state.theme = 'system'
  if (typeof state.lang !== 'string') state.lang = 'pt'
  if (typeof state.onboardingDone !== 'boolean') state.onboardingDone = false
  if (typeof state.activeSemesterId !== 'string' && state.activeSemesterId !== null) state.activeSemesterId = null

  if (!Array.isArray(state.semesters)) state.semesters = []
  if (!Array.isArray(state.classes)) state.classes = []
  state.tasks = (Array.isArray(state.tasks) ? state.tasks : []).map(normalizeTask).filter(Boolean)
  state.events = (Array.isArray(state.events) ? state.events : []).map(normalizeEvent).filter(Boolean)
  state.notes = (Array.isArray(state.notes) ? state.notes : []).map(normalizeNote).filter(Boolean)
  state.noteFolders = (Array.isArray(state.noteFolders) ? state.noteFolders : []).map(normalizeNoteFolder).filter(Boolean)
  if (!state.sharedNoteFolders || typeof state.sharedNoteFolders !== 'object' || Array.isArray(state.sharedNoteFolders)) {
    state.sharedNoteFolders = {}
  }
  state.habits = (Array.isArray(state.habits) ? state.habits : []).map(normalizeHabit).filter(Boolean)
  if (!Array.isArray(state.scheduleImports)) state.scheduleImports = []
  if (!state.kanban || typeof state.kanban !== 'object') state.kanban = {}
  if (!state.grades || typeof state.grades !== 'object') state.grades = {}

  state.settings = normalizeSettings(state.settings)

  if (!state.collab || typeof state.collab !== 'object') {
    state.collab = { userId: null, memberships: [] }
  }
  if (!Array.isArray(state.collab.memberships)) state.collab.memberships = []
  state.collab.memberships = state.collab.memberships.map(m => (
    typeof m?.teamKey === 'string' && m.teamKey.trim() ? m : { ...m, teamKey: null }
  ))
  if (typeof state.collab.userId !== 'string' && state.collab.userId !== null) state.collab.userId = null
  if (!Array.isArray(state.collab.aliasPromptedTeamIds)) state.collab.aliasPromptedTeamIds = []

  if (!state.collabRuntime || typeof state.collabRuntime !== 'object') {
    state.collabRuntime = { teams: {} }
  }

  state.focusSync = normalizeFocusSync(state.focusSync)
  state.breakSudoku = normalizeBreakSudoku(state.breakSudoku)
  state.lessons = normalizeLessons(state.lessons)

  state.pomodoros = (Array.isArray(state.pomodoros) ? state.pomodoros : []).map(withAggregateId)
  if (!state.taskAlertStates || typeof state.taskAlertStates !== 'object') state.taskAlertStates = {}
  if (!state.courseAvg || typeof state.courseAvg !== 'object') {
    state.courseAvg = { previousAvg: null, numSemesters: 0 }
  }
  if (!Number.isFinite(state.courseAvg.numSemesters)) state.courseAvg.numSemesters = 0
  if (!Array.isArray(state.holidays)) state.holidays = []
  if (!state.dismissedNextSemester || typeof state.dismissedNextSemester !== 'object') {
    state.dismissedNextSemester = {}
  }
  if (!state.presetUpdatedAt || typeof state.presetUpdatedAt !== 'object') {
    state.presetUpdatedAt = {}
  }

  state.agentRuntime = normalizeAgentRuntime(state.agentRuntime)
  state.agentJournal = normalizeAgentJournal(state.agentJournal)

  return state
}

const AGENT_IN_FLIGHT_STATUSES = ['planning', 'applying']
const AGENT_RUN_ENTITIES_DEFAULT = { tasks: [], events: [], notes: [], kanban: { cards: [] }, folders: [] }

function normalizeAgentRun(run) {
  if (!run || typeof run !== 'object') return null
  const status = AGENT_IN_FLIGHT_STATUSES.includes(run.status) ? 'interrupted' : run.status
  return {
    id: run.id,
    status,
    scope: run.scope ?? null,
    slot: run.slot ?? null,
    model: run.model ?? null,
    ops: Array.isArray(run.ops) ? run.ops : [],
    inverse: Array.isArray(run.inverse) ? run.inverse : [],
    entities: run.entities && typeof run.entities === 'object' ? run.entities : AGENT_RUN_ENTITIES_DEFAULT,
    createdAt: Number.isFinite(run.createdAt) ? run.createdAt : Date.now(),
  }
}

function normalizeAgentRuntime(agentRuntime) {
  if (!agentRuntime || typeof agentRuntime !== 'object') {
    return { runs: {}, activeRunId: null }
  }
  const rawRuns = agentRuntime.runs && typeof agentRuntime.runs === 'object' ? agentRuntime.runs : {}
  const runs = {}
  for (const [runId, run] of Object.entries(rawRuns)) {
    const normalized = normalizeAgentRun(run)
    if (normalized) runs[runId] = normalized
  }
  const activeRunId = typeof agentRuntime.activeRunId === 'string' && runs[agentRuntime.activeRunId]
    ? agentRuntime.activeRunId
    : null
  return { runs, activeRunId }
}

function normalizeAgentJournal(agentJournal) {
  if (!agentJournal || typeof agentJournal !== 'object' || !Array.isArray(agentJournal.entries)) {
    return { entries: [] }
  }
  return { entries: agentJournal.entries }
}
