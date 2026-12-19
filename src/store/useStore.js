import { create } from 'zustand'
import { nanoid } from '@/lib/ids'
import { saveState, forceSaveState } from './persist'
import { CURRENT_VERSION, migrateState, normalizeState } from './migrations'
import { EISENHOWER_DISMISSED, FREE_BOARD_ID, boardIdForTask, resolveKanbanPlacement } from '@/lib/taskUtils'
import { getWeekContext, remapTaskWeeks } from '@/lib/weekContext'
import { sortByOrder } from '@/lib/utils'
import { foldSemesterIntoAvg } from '@/lib/gradeUtils'
import { gradeBaselineFor } from '@/lib/weeklyReview/weeklyReview'
import { selectSemesterGPA } from './selectors'
import { buildClassIdMap, remapCarriedTasks, remapCarriedEvents } from '@/lib/semesterTransition'
import { cacheCollabUserId } from '@/lib/collab/identity'
import { mergeAppToggles, mergeSyncedState } from '@/lib/sync/threeWayMerge'
import { APP_TOGGLES_DEPTH, APP_TOGGLES_KEY, createSyncBase, syncBaseFor } from '@/lib/sync/syncBase'
import { readAppToggles, writeAppToggles } from '@/lib/sync/appToggles'
import { createFocusTomato } from '@/lib/focus/focusCycle'
import { foldPomodoros } from '@/lib/focus/pomodoroHistory'
import { planPomodoroRecovery, recoveryIntervalSecs } from '@/lib/focus/pomodoroRecovery'
import { getPeriodPomodoros } from '@/components/focus/pomodoro/utils'
import { resolveSeriesFolder } from '@/lib/notes/eventFolder'
import { defaultBreakActivity } from '@/lib/breakActivity/breakSettings'
import { withManualSession, withSessionPatch, withoutSession } from '@/lib/classes/lessons'
import { wipeOwnedData } from '@/lib/appOwnership'
import {
  emptyNotificationQueue, enqueueNotification, dismissToast as dismissToastEntry, readToast as readToastEntry,
  dismissActiveAlert as dismissActiveAlertEntry, clearUnread as clearUnreadEntry, clearAllUnread,
} from '@/lib/notifications/queue'
import {
  createAgentRun, appendOpsToRun, withRunStatus,
} from '@/lib/ai/agentOverlay'
import {
  buildJournalEntry, pushJournalEntry, isRunUndoable, isLifoUndoTarget, markEntryUndoable,
  removeJournalEntry, emptyJournal,
} from '@/lib/ai/journal'

const DEFAULT_COLUMNS = [
  { id: 'col_todo', title: 'To Do', order: 0 },
  { id: 'col_inprogress', title: 'In Progress', order: 1 },
  { id: 'col_done', title: 'Done', order: 2 },
]

function insertAt(list, item, index) {
  if (index === null || index < 0 || index > list.length) return [...list, item]
  return [...list.slice(0, index), item, ...list.slice(index)]
}

function sortedColumns(state, boardId) {
  const cols = state.kanban?.[boardId]?.columns ?? DEFAULT_COLUMNS
  return sortByOrder(cols)
}
function doneColumnIdFor(state, boardId) {
  const cols = sortedColumns(state, boardId)
  return cols[cols.length - 1]?.id ?? null
}
function firstColumnIdFor(state, boardId) {
  return sortedColumns(state, boardId)[0]?.id ?? null
}

function endOfColumnOrder(tasks, boardId, columnId) {
  const orders = tasks
    .filter(t => t.kanban?.columnId === columnId && boardIdForTask(t) === boardId)
    .map(t => (Number.isFinite(t.kanban.order) ? t.kanban.order : 0))
  return orders.length ? Math.max(...orders) + 1 : 0
}

function moveToColumn(tasks, task, columnId) {
  if (task.kanban?.columnId === columnId) return task.kanban
  return { ...task.kanban, columnId, order: endOfColumnOrder(tasks, boardIdForTask(task), columnId) }
}

function withWeeklyGradeBaseline(state, semesterId) {
  if (state.settings?.apps?.weeklyReview !== true) return state.settings
  const semester = state.semesters.find(candidate => candidate.id === semesterId) ?? null
  const { currentWeek } = getWeekContext({ mode: 'semesters', semester })
  if (!currentWeek) return state.settings
  const current = { semesterId, week: currentWeek, average: selectSemesterGPA(semesterId, state) }
  return { ...state.settings, weeklyReviewGrades: gradeBaselineFor(state.settings.weeklyReviewGrades, current) }
}

function applyTaskDone(state, id, resolveDone) {
  return {
    ...state,
    tasks: state.tasks.map(t => {
      if (t.id !== id) return t
      const done = resolveDone(t)
      if (done === t.done) return t
      const doneWeek = done ? currentWeekOf(state) : null
      if (!t.kanban) return { ...t, done, doneWeek }
      const boardId = boardIdForTask(t)
      const targetCol = done ? doneColumnIdFor(state, boardId) : firstColumnIdFor(state, boardId)
      return { ...t, done, doneWeek, kanban: moveToColumn(state.tasks, t, targetCol ?? t.kanban.columnId) }
    }),
  }
}

function currentWeekOf(state) {
  const mode = state.settings?.semesterMode ?? 'semesters'
  const semester = mode === 'none'
    ? null
    : (state.semesters?.find(x => x.id === state.activeSemesterId) ?? null)
  return getWeekContext({ mode, semester }).currentWeek
}

function unionApps(localApps, remoteApps) {
  const merged = { ...(localApps ?? {}) }
  for (const [id, remoteValue] of Object.entries(remoteApps ?? {})) {
    const localValue = merged[id]
    if (typeof localValue === 'boolean' || typeof remoteValue === 'boolean') {
      merged[id] = localValue === true || remoteValue === true
      continue
    }
    merged[id] = localValue !== undefined ? localValue : remoteValue
  }
  return merged
}

function mergeLocalSettings(base, localSettings, remoteSettings) {
  const settings = { ...remoteSettings, ...localSettings }
  const baseToggles = base?.[APP_TOGGLES_KEY]
  if (!baseToggles) return { ...settings, apps: unionApps(localSettings?.apps, remoteSettings?.apps) }
  const toggles = mergeAppToggles(baseToggles, readAppToggles(localSettings), readAppToggles(remoteSettings), APP_TOGGLES_DEPTH)
  return writeAppToggles(settings, toggles)
}

function latestPresetUpdates(localUpdates, remoteUpdates) {
  const merged = { ...(remoteUpdates ?? {}) }
  for (const [key, updatedAt] of Object.entries(localUpdates ?? {})) {
    merged[key] = Math.max(merged[key] ?? 0, updatedAt ?? 0)
  }
  return merged
}

export function mergeNotesOnImport(localNotes, remoteNotes) {
  const local = Array.isArray(localNotes) ? localNotes : []
  const remote = Array.isArray(remoteNotes) ? remoteNotes : []
  const localAuthoritativeById = new Map(
    local.filter(n => n?.offlineOnly).map(n => [n.id, n]),
  )
  const remoteIds = new Set(remote.map(n => n?.id))
  return [
    ...remote.map(n => localAuthoritativeById.get(n?.id) ?? n),
    ...local.filter(n => n?.offlineOnly && !remoteIds.has(n.id)),
  ]
}

function mergeStateOnHydrate(diskState, s) {
  if (s.hydrated) return s
  if (!s.dirtiedBeforeHydrate) {
    return { ...diskState, hydrated: true }
  }

  const diskTasks = Array.isArray(diskState?.tasks) ? diskState.tasks : []
  const currentTasks = Array.isArray(s?.tasks) ? s.tasks : []
  const diskTaskIds = new Set(diskTasks.map(t => t.id))
  const mergedTasks = [...diskTasks, ...currentTasks.filter(t => !diskTaskIds.has(t.id))]

  const diskSemesters = Array.isArray(diskState?.semesters) ? diskState.semesters : []
  const currentSemesters = Array.isArray(s?.semesters) ? s.semesters : []
  const diskSemIds = new Set(diskSemesters.map(sem => sem.id))
  const mergedSemesters = [...diskSemesters, ...currentSemesters.filter(sem => !diskSemIds.has(sem.id))]

  const diskClasses = Array.isArray(diskState?.classes) ? diskState.classes : []
  const currentClasses = Array.isArray(s?.classes) ? s.classes : []
  const diskClassIds = new Set(diskClasses.map(c => c.id))
  const mergedClasses = [...diskClasses, ...currentClasses.filter(c => !diskClassIds.has(c.id))]

  const diskNotes = Array.isArray(diskState?.notes) ? diskState.notes : []
  const currentNotes = Array.isArray(s?.notes) ? s.notes : []
  const diskNoteIds = new Set(diskNotes.map(n => n.id))
  const mergedNotes = [...diskNotes, ...currentNotes.filter(n => !diskNoteIds.has(n.id))]

  const diskNoteFolders = Array.isArray(diskState?.noteFolders) ? diskState.noteFolders : []
  const currentNoteFolders = Array.isArray(s?.noteFolders) ? s.noteFolders : []
  const diskFolderIds = new Set(diskNoteFolders.map(f => f.id))
  const mergedNoteFolders = [...diskNoteFolders, ...currentNoteFolders.filter(f => !diskFolderIds.has(f.id))]

  const diskHabits = Array.isArray(diskState?.habits) ? diskState.habits : []
  const currentHabits = Array.isArray(s?.habits) ? s.habits : []
  const diskHabitIds = new Set(diskHabits.map(g => g.id))
  const mergedHabits = [...diskHabits, ...currentHabits.filter(g => !diskHabitIds.has(g.id))]

  const diskKanban = diskState?.kanban && typeof diskState.kanban === 'object' ? diskState.kanban : {}
  const currentKanban = s?.kanban && typeof s.kanban === 'object' ? s.kanban : {}
  const mergedKanban = { ...currentKanban, ...diskKanban }

  const diskCollab = diskState?.collab && typeof diskState.collab === 'object' ? diskState.collab : { userId: null, memberships: [] }
  const currentCollab = s?.collab && typeof s.collab === 'object' ? s.collab : { userId: null, memberships: [] }
  const diskMemberships = Array.isArray(diskCollab.memberships) ? diskCollab.memberships : []
  const currentMemberships = Array.isArray(currentCollab.memberships) ? currentCollab.memberships : []
  const diskTeamIds = new Set(diskMemberships.map(m => m.teamId))
  const mergedMemberships = [...diskMemberships, ...currentMemberships.filter(m => !diskTeamIds.has(m.teamId))]

  return {
    ...s,
    ...diskState,
    activeSemesterId: diskState?.activeSemesterId ?? s?.activeSemesterId ?? null,
    semesters: mergedSemesters,
    classes: mergedClasses,
    tasks: mergedTasks,
    notes: mergedNotes,
    noteFolders: mergedNoteFolders,
    habits: mergedHabits,
    kanban: mergedKanban,
    collab: {
      userId: diskCollab.userId ?? currentCollab.userId,
      memberships: mergedMemberships,
    },
    settings: {
      ...(s?.settings ?? {}),
      ...(diskState?.settings ?? {}),
    },
    sharedNoteFolders: {
      ...(s?.sharedNoteFolders ?? {}),
      ...(diskState?.sharedNoteFolders ?? {}),
    },
    grades: diskState?.grades && Object.keys(diskState.grades).length ? diskState.grades : (s?.grades ?? {}),
    courseAvg: diskState?.courseAvg ?? s?.courseAvg,
    holidays: diskState?.holidays?.length ? diskState.holidays : (s?.holidays ?? []),
    hydrated: true,
    dirtiedBeforeHydrate: undefined,
  }
}

function buildInitialState() {
  return {
    version: CURRENT_VERSION,
    theme: 'system',
    lang: 'pt',
    onboardingDone: false,
    activeTab: null,
    currentTab: null,
    aiContextRequest: null,
    proactiveSuggestion: null,
    requestedNoteId: null,
    openNoteId: null,
    settingsSearchRequest: null,
    quickActionUndo: null,
    scheduleImports: [],
    activeSemesterId: null,
    semesters: [],
    classes: [],
    tasks: [],
    events: [],
    notes: [],
    noteFolders: [],
    sharedNoteFolders: {},
    habits: [],
    kanban: {},
    grades: {},
    settings: {
      defaultWeekRangeSpan: 1,
      gradeScale: 20,
      passThreshold: 9.5,
      taskSpanMode: 'single',
      kanbanShowChecklistInline: false,
      kanbanChecklistPreviewMode: 'none',
      kanbanAutoAddToFirstColumn: false,
      kanbanSeparateByTeam: true,
      kanbanSeparateByClass: false,
      notesViewMode: 'mosaic',
      notesMathEnabled: false,
      notesCalendarLink: false,
      calendarNowColor: null,
      weekStartsOn: 1,
      speechInputEnabled: false,
      notesMathSolveEquations: true,
      notesMathSelectionGraph: true,
      notesMathStepByStep: true,
      notifications: { enabled: true, intrusiveness: 'toast', vibrate: false, sound: false, browserPush: false, bellVisibility: 'hideEmpty' },
      taskAlertsEnabled: false,
      taskAlertsInApp: true,
      taskReminderOffsets: [0],
      taskReminderTime: '09:00',
      taskDefaultToCalendar: false,
      hideCompletedTasks: false,
      defaultTab: 'last',
      focus: {
        useInterval: true, intervalMins: 25, intervalBreakMins: 5,
        useScheduled: false, scheduledBreakMins: 5, scheduledTimes: [],
        useTimer: false, timerMins: 25,
        focusLabel: '', breakLabel: '',
        intervalResetMode: 'reset',
        alertsEnabled: true,
      },
      pomodoro: {
        enabled: false,
        resetPeriod: 'week',
        trackStats: false,
        showAbandoned: true,
        showPeriodStats: true,
        showOverlay: false,
        requireFocusOnScreen: true,
      },
      collabEnabled: false,
      workMode: false,
      semesterMode: 'semesters',
      navbar: { order: ['tasks', 'kanban', 'grades', 'calendar', 'focus', 'settings'], visibility: {}, folders: [], showAddButton: false, labelMode: 'both', mobilePosition: 'bottom', addAction: 'task', addButtonLabel: '', customNames: {} },
      standby: { enabled: false, panelCount: 3, panes: ['wheel-time', 'calendar', 'tasks-by-category'] },
      breakActivity: defaultBreakActivity(),
      apps: { collab: false, notes: false, eisenhower: false, googleCalendar: false, habits: false },
    },
    collab: {
      userId: null,
      memberships: [],
      aliasPromptedTeamIds: [],
    },
    collabRuntime: {
      teams: {},
    },
    focusSync: {
      status: 'paused',
      phase: 'focus',
      startedAt: null,
      totalElapsedBase: 0,
      cycleElapsedBase: 0,
      breakSecsLeftBase: 0,
      activeBreakSource: null,
      updatedAt: 0,
    },
    pomodoros: [],
    breakSudoku: null,
    lessons: null,
    resetSignal: null,
    taskAlertStates: {},
    notificationQueue: emptyNotificationQueue(),
    courseAvg: { previousAvg: null, numSemesters: 0 },
    holidays: [],
    dismissedNextSemester: {},
    presetUpdatedAt: {},
    agentRuntime: { runs: {}, activeRunId: null },
    agentJournal: { entries: [] },
    syncBase: null,
  }
}

const initialState = buildInitialState()

export const useStore = create((set, get) => ({
  ...initialState,

  // --- Theme ---
  setTheme: theme => set(s => persist({ ...s, theme })),

  // --- Language ---
  setLang: lang => set(s => persist({ ...s, lang })),

  setActiveTab: tab => set(s => ({ ...s, activeTab: tab })),
  setCurrentTab: tab => set(s => ({ ...s, currentTab: tab })),
  setOpenNoteId: id => set(s => ({ ...s, openNoteId: id })),
  requestAiContext: tab => set(s => ({
    ...s,
    activeTab: 'aiAssistant',
    aiContextRequest: { tab, noteId: tab === 'notes' ? s.openNoteId : null, at: Date.now() },
  })),
  clearAiContextRequest: () => set(s => ({ ...s, aiContextRequest: null })),
  setProactiveSuggestion: suggestion => set(s => ({ ...s, proactiveSuggestion: suggestion })),
  clearProactiveSuggestion: () => set(s => ({ ...s, proactiveSuggestion: null })),
  openProactiveSuggestion: suggestion => set(s => ({
    ...s,
    activeTab: 'aiAssistant',
    proactiveSuggestion: null,
    aiContextRequest: { tab: 'aiAssistant', suggestionText: suggestion?.text ?? '', at: Date.now() },
  })),
  setRequestedNote: id => set(s => ({ ...s, requestedNoteId: id })),
  requestSettingsSearch: query => set(s => ({ ...s, activeTab: 'settings', settingsSearchRequest: query })),
  clearSettingsSearchRequest: () => set(s => ({ ...s, settingsSearchRequest: null })),
  setQuickActionUndo: entry => set(s => ({ ...s, quickActionUndo: entry })),

  openNoteForEvent: ({ key, title, seriesKey, seriesName }) => {
    const existing = (get().notes ?? []).find(n => n.linkedEventKey === key)
    if (existing) {
      set(s => persist({ ...s, notes: (s.notes ?? []).map(n => (
        n.id === existing.id && n.archived ? { ...n, archived: false, archivedAt: null } : n
      )), activeTab: 'notes', requestedNoteId: existing.id }))
      return existing.id
    }

    const id = nanoid()
    const now = Date.now()
    set(s => {
      const order = (s.notes ?? []).reduce((m, n) => Math.min(m, n.order ?? 0), 0) - 1
      const { folders, folderId } = resolveSeriesFolder(s.noteFolders, seriesKey, seriesName)

      return persist({
        ...s,
        noteFolders: folders,
        notes: [...(s.notes ?? []), {
          id, title: title ?? '', kind: 'text', body: '', doc: null, strokes: [],
          favorite: false, archived: false, archivedAt: null, folderId,
          order, createdAt: now, updatedAt: now, linkedEventKey: key,
        }],
        activeTab: 'notes',
        requestedNoteId: id,
      })
    })
    return id
  },

  disableApp: (appId, cleanup) => set(s => {
    const wiped = wipeOwnedData(s, appId, initialState)
    return persist(cleanup ? cleanup(wiped) : wiped)
  }),
  wipeCollabData: () => set(s => persist({
    ...s,
    settings: { ...s.settings, collabEnabled: false, apps: { ...s.settings.apps, collab: false } },
    collab: { userId: null, memberships: [] },
    collabRuntime: { teams: {} },
    tasks: (s.tasks ?? []).map(t => (t.sharedRef || t.sharedMeta) ? { ...t, sharedRef: null, sharedMeta: null } : t),
  })),

  // --- Onboarding ---
  completeOnboarding: () => set(s => persist({ ...s, onboardingDone: true })),

  // --- Semesters ---
  addSemester: data => {
    const id = nanoid()
    set(s => persist({
      ...s,
      activeSemesterId: id,
      semesters: [...s.semesters, { id, ...data }],
      kanban: { ...s.kanban, [id]: { columns: DEFAULT_COLUMNS } },
    }))
    return id
  },
  updateSemester: (id, data) => set(s => persist({
    ...s,
    semesters: s.semesters.map(sem => sem.id === id ? { ...sem, ...data } : sem),
  })),
  deleteSemester: id => set(s => persist({
    ...s,
    activeSemesterId: s.activeSemesterId === id ? (s.semesters.find(x => x.id !== id)?.id ?? null) : s.activeSemesterId,
    semesters: s.semesters.filter(x => x.id !== id),
    classes: s.classes.filter(c => c.semesterId !== id),
    tasks: s.tasks.filter(t => t.semesterId !== id),
    events: (s.events ?? []).filter(e => e.semesterId !== id),
    holidays: (s.holidays ?? []).filter(h => h.semesterId !== id),
    kanban: Object.fromEntries(Object.entries(s.kanban).filter(([k]) => k !== id)),
    grades: Object.fromEntries(Object.entries(s.grades).filter(([k]) => k !== id)),
    dismissedNextSemester: Object.fromEntries(
      Object.entries(s.dismissedNextSemester ?? {}).filter(([k]) => k !== id)
    ),
  })),
  setActiveSemester: id => set(s => persist({ ...s, activeSemesterId: id })),
  reassignSemesterData: (oldId, newId, carry, fromDate) => set(s => {
    const classIdByOldId = buildClassIdMap(s.classes, oldId, newId)
    const opts = { oldSemesterId: oldId, newSemesterId: newId, fromDate, carry, classIdByOldId }
    return persist({
      ...s,
      tasks: remapCarriedTasks(s.tasks, opts),
      events: remapCarriedEvents(s.events ?? [], opts),
    })
  }),
  advanceCourseAvg: (gpa, countsTowardAvg) => set(s => {
    if (!countsTowardAvg || gpa == null) return s
    const { previousAvg, numSemesters } = s.courseAvg ?? { previousAvg: null, numSemesters: 0 }
    return persist({
      ...s,
      courseAvg: {
        previousAvg: foldSemesterIntoAvg(previousAvg, numSemesters, gpa),
        numSemesters: (numSemesters ?? 0) + 1,
      },
    })
  }),

  // --- Classes ---
  addClass: data => set(s => persist({ ...s, classes: [...s.classes, { id: nanoid(), ects: 6, ...data }] })),
  updateClass: (id, data) => set(s => persist({
    ...s, classes: s.classes.map(c => c.id === id ? { ...c, ...data } : c),
  })),
  deleteClass: id => set(s => persist({
    ...s,
    classes: s.classes.filter(c => c.id !== id),
    tasks: s.tasks.filter(t => t.classId !== id),
  })),

  // --- Tasks ---
  addTask: data => set(s => {
    const newTask = {
      id: nanoid(),
      done: false,
      views: { list: true, kanban: false, calendar: false },
      kanban: null,
      recurrence: null,
      recurrenceExceptions: {},
      eisenhower: null,
      ...data,
    }
    const placement = resolveKanbanPlacement(newTask, null, s, firstColumnIdFor, currentWeekOf(s))
    newTask.views = placement.views
    newTask.kanban = placement.kanban
    return persist({ ...s, tasks: [...s.tasks, newTask] })
  }),
  setTaskEisenhower: (id, quadrant) => set(s => persist({
    ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, eisenhower: quadrant } : t),
  })),
  clearEisenhowerDone: () => set(s => persist({
    ...s,
    tasks: s.tasks.map(t => (t.done && t.eisenhower !== EISENHOWER_DISMISSED
      ? { ...t, eisenhower: EISENHOWER_DISMISSED }
      : t)),
  })),
  toggleTask: id => set(s => persist(applyTaskDone(s, id, task => !task.done))),
  setTaskDone: (id, done) => set(s => persist(applyTaskDone(s, id, () => done))),
  toggleRecurringOccurrence: (templateId, dateISO) => set(s => persist({
    ...s,
    tasks: s.tasks.map(t => {
      if (t.id !== templateId) return t
      const prev = t.recurrenceExceptions ?? {}
      const prevEntry = prev[dateISO] ?? {}
      const nextDone = !prevEntry.done
      return {
        ...t,
        recurrenceExceptions: { ...prev, [dateISO]: { ...prevEntry, done: nextDone } },
      }
    }),
  })),
  updateTask: (id, data) => set(s => persist({
    ...s,
    tasks: s.tasks.map(t => {
      if (t.id !== id) return t
      const updated = { ...t, ...data }
      const placement = resolveKanbanPlacement(updated, t, s, firstColumnIdFor, currentWeekOf(s))
      return { ...updated, views: placement.views, kanban: placement.kanban }
    }),
  })),
  dismissTaskAlert: (taskId, date) => set(s => {
    const key = `${taskId}:${date}`
    const prev = s.taskAlertStates ?? {}
    const entry = prev[key] ?? {}
    return persist({
      ...s,
      taskAlertStates: {
        ...prev,
        [key]: {
          ...entry,
          hidden: true,
          remindAt: entry.remindAt ?? null,
        },
      },
    })
  }),
  setTaskAlertReminder: (taskId, date, remindAt) => set(s => {
    const key = `${taskId}:${date}`
    const prev = s.taskAlertStates ?? {}
    return persist({
      ...s,
      taskAlertStates: {
        ...prev,
        [key]: {
          hidden: true,
          remindAt,
        },
      },
    })
  }),
  clearTaskAlertState: (taskId, date) => set(s => {
    const key = `${taskId}:${date}`
    const prev = { ...(s.taskAlertStates ?? {}) }
    delete prev[key]
    return persist({ ...s, taskAlertStates: prev })
  }),
  queueNotification: (entry, intrusiveness) => set(s => ({
    ...s,
    notificationQueue: enqueueNotification(s.notificationQueue, entry, intrusiveness),
  })),
  dismissNotificationToast: id => set(s => ({
    ...s,
    notificationQueue: dismissToastEntry(s.notificationQueue, id),
  })),
  readNotificationToast: id => set(s => ({
    ...s,
    notificationQueue: readToastEntry(s.notificationQueue, id),
  })),
  dismissActiveNotificationAlert: () => set(s => ({
    ...s,
    notificationQueue: dismissActiveAlertEntry(s.notificationQueue),
  })),
  clearUnreadNotification: id => set(s => ({
    ...s,
    notificationQueue: clearUnreadEntry(s.notificationQueue, id),
  })),
  clearAllUnreadNotifications: () => set(s => ({
    ...s,
    notificationQueue: clearAllUnread(s.notificationQueue),
  })),
  removeTasks: ids => set(s => persist({ ...s, tasks: s.tasks.filter(t => !ids.includes(t.id)) })),
  restoreTask: (task, index = null) => set(s => persist({
    ...s,
    tasks: s.tasks.some(t => t.id === task.id)
      ? s.tasks.map(t => t.id === task.id ? task : t)
      : insertAt(s.tasks, task, index),
  })),
  deleteTask: id => set(s => persist({
    ...s,
    tasks: s.tasks.reduce((acc, t) => {
      if (t.id !== id) { acc.push(t); return acc }
      if (t.views?.kanban) acc.push({ ...t, views: { ...t.views, list: false } })
      return acc
    }, []),
  })),

  // --- Events ---
  addEvent: data => set(s => persist({
    ...s,
    events: [...(s.events ?? []), { id: nanoid(), semesterId: null, allDay: true, color: null, note: '', startTime: null, endTime: null, updatedAt: Date.now(), ...data }],
  })),
  updateEvent: (id, data) => set(s => persist({
    ...s, events: (s.events ?? []).map(e => e.id === id ? { ...e, ...data, updatedAt: Date.now() } : e),
  })),
  deleteEvent: id => set(s => persist({ ...s, events: (s.events ?? []).filter(e => e.id !== id) })),
  recordScheduleImport: entry => set(s => persist({
    ...s, scheduleImports: [...(s.scheduleImports ?? []), entry],
  })),
  removeImportedEvents: importId => set(s => persist({
    ...s,
    events: (s.events ?? []).filter(e => e.importId !== importId),
    scheduleImports: (s.scheduleImports ?? []).filter(i => i.id !== importId),
  })),
  upsertGoogleEvent: event => set(s => {
    const events = s.events ?? []
    const idx = events.findIndex(e => e.googleEventId === event.googleEventId)
    if (idx === -1) return persist({ ...s, events: [...events, event] })
    const next = [...events]
    next[idx] = { ...next[idx], ...event }
    return persist({ ...s, events: next })
  }),
  removeGoogleEvent: googleEventId => set(s => persist({
    ...s, events: (s.events ?? []).filter(e => e.googleEventId !== googleEventId),
  })),

  // --- Notes ---
  addNote: data => set(s => {
    const now = Date.now()
    const order = (s.notes ?? []).reduce((m, n) => Math.min(m, n.order ?? 0), 0) - 1
    return persist({
      ...s,
      notes: [...(s.notes ?? []), { id: nanoid(), title: '', kind: 'text', body: '', doc: null, strokes: [], favorite: false, archived: false, archivedAt: null, folderId: null, offlineOnly: false, order, createdAt: now, updatedAt: now, ...data }],
    })
  }),
  updateNote: (id, data) => set(s => persist({
    ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, ...data, updatedAt: Date.now() } : n),
  })),
  deleteNote: id => set(s => persist({ ...s, notes: (s.notes ?? []).filter(n => n.id !== id) })),
  toggleFavoriteNote: id => set(s => persist({
    ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, favorite: !n.favorite } : n),
  })),
  toggleOfflineOnlyNote: id => set(s => persist({
    ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, offlineOnly: !n.offlineOnly, updatedAt: Date.now() } : n),
  })),
  archiveNote: id => set(s => persist({
    ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, archived: true, archivedAt: Date.now(), updatedAt: Date.now() } : n),
  })),
  unarchiveNote: id => set(s => persist({
    ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, archived: false, archivedAt: null, updatedAt: Date.now() } : n),
  })),
  moveNoteToFolder: (id, folderId) => set(s => {
    if (typeof id === 'string' && id.startsWith('shared:')) {
      return persist({
        ...s,
        sharedNoteFolders: { ...(s.sharedNoteFolders ?? {}), [id]: folderId },
      })
    }
    return persist({
      ...s, notes: (s.notes ?? []).map(n => n.id === id ? { ...n, folderId, updatedAt: Date.now() } : n),
    })
  }),
  reorderNotes: orderedIds => set(s => {
    const rank = Object.fromEntries(orderedIds.map((id, i) => [id, i]))
    return persist({
      ...s,
      notes: (s.notes ?? []).map(n => n.id in rank ? { ...n, order: rank[n.id] } : n),
    })
  }),
  addNoteFolder: (name, parentId = null) => set(s => {
    const order = (s.noteFolders ?? []).reduce((m, f) => Math.min(m, f.order ?? 0), 0) - 1
    return persist({
      ...s, noteFolders: [...(s.noteFolders ?? []), { id: nanoid(), name: name || 'Folder', parentId, order }],
    })
  }),
  renameNoteFolder: (id, name) => set(s => persist({
    ...s, noteFolders: (s.noteFolders ?? []).map(f => f.id === id ? { ...f, name } : f),
  })),
  moveNoteFolder: (id, parentId) => set(s => {
    if (id === parentId) return s
    const all = s.noteFolders ?? []
    let cursor = parentId
    while (cursor) {
      if (cursor === id) return s
      cursor = all.find(f => f.id === cursor)?.parentId ?? null
    }
    return persist({ ...s, noteFolders: all.map(f => f.id === id ? { ...f, parentId } : f) })
  }),
  reorderNoteFolders: orderedIds => set(s => {
    const rank = Object.fromEntries(orderedIds.map((id, i) => [id, i]))
    return persist({ ...s, noteFolders: (s.noteFolders ?? []).map(f => f.id in rank ? { ...f, order: rank[f.id] } : f) })
  }),
  deleteNoteFolder: id => set(s => {
    const parentId = (s.noteFolders ?? []).find(f => f.id === id)?.parentId ?? null
    const sharedNoteFolders = Object.fromEntries(
      Object.entries(s.sharedNoteFolders ?? {}).map(([key, val]) => [key, val === id ? parentId : val]),
    )
    return persist({
      ...s,
      noteFolders: (s.noteFolders ?? []).filter(f => f.id !== id).map(f => f.parentId === id ? { ...f, parentId } : f),
      notes: (s.notes ?? []).map(n => n.folderId === id ? { ...n, folderId: parentId } : n),
      sharedNoteFolders,
    })
  }),

  // --- Habits ---
  addHabit: data => set(s => {
    const now = Date.now()
    return persist({
      ...s,
      habits: [...(s.habits ?? []), {
        id: nanoid(),
        title: '',
        cadenceDays: 1,
        weekdays: [],
        requireNote: false,
        color: null,
        tone: 'warm',
        customMessage: '',
        targetKind: 'endless',
        targetCount: null,
        targetDate: null,
        createdAt: now,
        checkIns: {},
        ...data,
      }],
    })
  }),
  updateHabit: (id, data) => set(s => persist({
    ...s, habits: (s.habits ?? []).map(g => g.id === id ? { ...g, ...data } : g),
  })),
  deleteHabit: id => set(s => persist({ ...s, habits: (s.habits ?? []).filter(g => g.id !== id) })),
  checkInHabit: (id, periodKey, note = '') => set(s => persist({
    ...s,
    habits: (s.habits ?? []).map(g => g.id === id
      ? { ...g, checkIns: { ...(g.checkIns ?? {}), [periodKey]: { at: Date.now(), note } } }
      : g),
  })),
  undoHabitCheckIn: (id, periodKey) => set(s => persist({
    ...s,
    habits: (s.habits ?? []).map(g => {
      if (g.id !== id) return g
      const checkIns = { ...(g.checkIns ?? {}) }
      delete checkIns[periodKey]
      return { ...g, checkIns }
    }),
  })),

  // --- Kanban (backed by unified tasks) ---
  addKanbanCard: (semId, card) => set(s => {
    const board = s.kanban[semId] ?? { columns: DEFAULT_COLUMNS }
    const semesterId = semId === FREE_BOARD_ID ? null : semId
    const { columnId, order, checklist, sourceTaskId, ...rest } = card
    if (sourceTaskId) {
      return persist({
        ...s,
        tasks: s.tasks.map(t => t.id === sourceTaskId
          ? { ...t, views: { ...t.views, kanban: true }, kanban: { columnId, order, checklist: checklist ?? [] } }
          : t),
        kanban: { ...s.kanban, [semId]: board },
      })
    }
    const newTask = {
      id: nanoid(),
      semesterId,
      done: false,
      priority: null,
      dueDate: null,
      classId: null,
      weekStart: 1,
      weekEnd: 1,
      ...rest,
      views: { list: false, kanban: true, calendar: false },
      kanban: { columnId, order, checklist: checklist ?? [] },
    }
    return persist({ ...s, tasks: [...s.tasks, newTask], kanban: { ...s.kanban, [semId]: board } })
  }),
  updateKanbanCard: (semId, cardId, data) => set(s => {
    const { columnId, order, checklist, checklistPreview, ...taskFields } = data
    const kanbanPatch = {}
    if (columnId !== undefined) kanbanPatch.columnId = columnId
    if (order !== undefined) kanbanPatch.order = order
    if (checklist !== undefined) kanbanPatch.checklist = checklist
    if (checklistPreview !== undefined) kanbanPatch.checklistPreview = checklistPreview
    return persist({
      ...s,
      tasks: s.tasks.map(t => t.id === cardId
        ? { ...t, ...taskFields, kanban: { ...t.kanban, ...kanbanPatch } }
        : t),
    })
  }),
  moveKanbanCard: (semId, cardId, targetColId) => set(s => {
    const doneCol = doneColumnIdFor(s, semId)
    return persist({
      ...s,
      tasks: s.tasks.map(t => {
        if (t.id !== cardId) return t
        const done = doneCol == null ? t.done : targetColId === doneCol
        return { ...t, done, kanban: moveToColumn(s.tasks, t, targetColId) }
      }),
    })
  }),
  reorderKanbanCards: (semId, columnId, orderedIds) => set(s => {
    const doneCol = doneColumnIdFor(s, semId)
    const position = new Map(orderedIds.map((id, i) => [id, i]))
    return persist({
      ...s,
      tasks: s.tasks.map(t => {
        if (!position.has(t.id)) return t
        const done = doneCol == null ? t.done : columnId === doneCol
        return { ...t, done, kanban: { ...t.kanban, columnId, order: position.get(t.id) } }
      }),
    })
  }),
  deleteKanbanCard: (semId, cardId) => set(s => persist({
    ...s,
    tasks: s.tasks.reduce((acc, t) => {
      if (t.id !== cardId) { acc.push(t); return acc }
      if (t.views?.list) acc.push({ ...t, views: { ...t.views, kanban: false } })
      return acc
    }, []),
  })),
  deleteKanbanCardBySharedRef: (sharedCardId) => set(s => persist({
    ...s,
    tasks: s.tasks.filter(t => t?.sharedRef?.sharedCardId !== sharedCardId),
  })),
  clearKanbanDone: semId => set(s => {
    const board = s.kanban[semId]
    const sorted = sortByOrder(board?.columns ?? [])
    const doneColId = sorted[sorted.length - 1]?.id
    return persist({
      ...s,
      tasks: s.tasks.reduce((acc, t) => {
        const onBoard = boardIdForTask(t) === semId && t.views?.kanban && t.kanban?.columnId === doneColId
        if (!onBoard) { acc.push(t); return acc }
        if (t.views?.list) acc.push({ ...t, views: { ...t.views, kanban: false } })
        return acc
      }, []),
    })
  }),
  wipeKanban: semId => set(s => ({
    ...persist({
      ...s,
      tasks: s.tasks.reduce((acc, t) => {
        const onBoard = boardIdForTask(t) === semId && t.views?.kanban
        if (!onBoard) { acc.push(t); return acc }
        if (t.views?.list) acc.push({ ...t, views: { ...t.views, kanban: false } })
        return acc
      }, []),
    }),
  })),
  ensureKanbanBoard: semId => set(s => {
    if (s.kanban[semId]?.columns?.length) return s
    return persist({ ...s, kanban: { ...s.kanban, [semId]: { columns: DEFAULT_COLUMNS } } })
  }),
  addKanbanColumn: (semId, title) => set(s => {
    const board = s.kanban[semId] ?? { columns: DEFAULT_COLUMNS }
    const order = board.columns.length
    return persist({ ...s, kanban: { ...s.kanban, [semId]: { ...board, columns: [...board.columns, { id: nanoid(), title, order }] } } })
  }),
  updateKanbanColumn: (semId, colId, title) => set(s => {
    const board = s.kanban[semId]
    return persist({ ...s, kanban: { ...s.kanban, [semId]: { ...board, columns: board.columns.map(c => c.id === colId ? { ...c, title } : c) } } })
  }),
  reorderKanbanColumns: (semId, orderedIds) => set(s => {
    const board = s.kanban[semId]
    if (!board) return s
    const rank = Object.fromEntries(orderedIds.map((id, i) => [id, i]))
    return persist({ ...s, kanban: { ...s.kanban, [semId]: { ...board, columns: board.columns.map(c => ({ ...c, order: rank[c.id] ?? c.order })) } } })
  }),
  deleteKanbanColumn: (semId, colId) => set(s => {
    const board = s.kanban[semId]
    return persist({
      ...s,
      kanban: { ...s.kanban, [semId]: { ...board, columns: board.columns.filter(c => c.id !== colId) } },
      tasks: s.tasks.reduce((acc, t) => {
        const inColumn = boardIdForTask(t) === semId && t.views?.kanban && t.kanban?.columnId === colId
        if (!inColumn) { acc.push(t); return acc }
        if (t.views?.list) acc.push({ ...t, views: { ...t.views, kanban: false } })
        return acc
      }, []),
    })
  }),

  // --- Grades ---
  setGradeComponents: (semId, classId, components) => set(s => {
    const semGrades = s.grades[semId] ?? {}
    const classGrades = semGrades[classId] ?? { components: [], targetGrade: 9.5 }
    return persist({
      ...s,
      settings: withWeeklyGradeBaseline(s, semId),
      grades: { ...s.grades, [semId]: { ...semGrades, [classId]: { ...classGrades, components } } },
    })
  }),
  setTargetGrade: (semId, classId, targetGrade) => set(s => {
    const semGrades = s.grades[semId] ?? {}
    const classGrades = semGrades[classId] ?? { components: [], targetGrade: 9.5 }
    return persist({ ...s, grades: { ...s.grades, [semId]: { ...semGrades, [classId]: { ...classGrades, targetGrade } } } })
  }),

  // --- Holidays ---
  addHoliday: (semesterId, data) => set(s => persist({ ...s, holidays: [...(s.holidays ?? []), { id: nanoid(), semesterId, ...data }] })),
  deleteHoliday: id => set(s => persist({ ...s, holidays: (s.holidays ?? []).filter(h => h.id !== id) })),

  // --- Settings ---
  updateSettings: data => set(s => persist({ ...s, settings: { ...s.settings, ...data } })),
  setSemesterMode: modeArg => set(s => {
    const mode = modeArg === 'none' ? 'none' : 'semesters'
    if ((s.settings?.semesterMode ?? 'semesters') === mode) return s
    const semester = mode === 'none'
      ? null
      : (s.semesters.find(x => x.id === s.activeSemesterId) ?? null)
    const ctx = getWeekContext({ mode, semester })
    return persist({
      ...s,
      settings: { ...s.settings, semesterMode: mode },
      tasks: remapTaskWeeks(s.tasks, ctx),
    })
  }),
  updateFocusSettings: data => set(s => persist({
    ...s, settings: { ...s.settings, focus: { ...s.settings.focus, ...data } }
  })),
  updatePomodoroSettings: data => set(s => persist({
    ...s, settings: { ...s.settings, pomodoro: { ...s.settings.pomodoro, ...data } }
  })),
  updateBreakActivitySettings: data => set(s => persist({
    ...s, settings: { ...s.settings, breakActivity: { ...(s.settings.breakActivity ?? defaultBreakActivity()), ...data } }
  })),
  setBreakSudoku: breakSudoku => set(s => persist({ ...s, breakSudoku })),
  addManualLesson: (classId, { date, type }) => {
    const key = `man:${nanoid()}`
    set(s => persist({ ...s, lessons: withManualSession(s.lessons, classId, { key, date, type }) }))
    return key
  },
  patchLessonSession: (classId, key, patch) => set(s => persist({
    ...s, lessons: withSessionPatch(s.lessons, classId, key, patch),
  })),
  removeLessonSession: (classId, key) => set(s => persist({ ...s, lessons: withoutSession(s.lessons, classId, key) })),
  setCollabUserId: userId => set(s => persist({
    ...s,
    collab: {
      ...(s.collab ?? { userId: null, memberships: [] }),
      userId,
    },
  })),
  addCollabMembership: membership => set(s => {
    const collab = s.collab ?? { userId: null, memberships: [] }
    const existing = (collab.memberships ?? []).find(m => m.teamId === membership.teamId)
    const memberships = existing
      ? collab.memberships.map(m => m.teamId === membership.teamId ? { ...m, ...membership } : m)
      : [...(collab.memberships ?? []), membership]
    return persist({ ...s, collab: { ...collab, memberships } })
  }),
  updateCollabMembership: (teamId, data) => set(s => {
    const collab = s.collab ?? { userId: null, memberships: [] }
    const memberships = (collab.memberships ?? []).map(m => m.teamId === teamId ? { ...m, ...data } : m)
    return persist({ ...s, collab: { ...collab, memberships } })
  }),
  markCollabAliasPrompted: teamId => set(s => {
    const collab = s.collab ?? { userId: null, memberships: [], aliasPromptedTeamIds: [] }
    const prompted = collab.aliasPromptedTeamIds ?? []
    if (prompted.includes(teamId)) return s
    return persist({
      ...s,
      collab: { ...collab, aliasPromptedTeamIds: [...prompted, teamId] },
    })
  }),
  removeCollabMembership: teamId => set(s => {
    const collab = s.collab ?? { userId: null, memberships: [] }
    const memberships = (collab.memberships ?? []).filter(m => m.teamId !== teamId)
    const teams = { ...(s.collabRuntime?.teams ?? {}) }
    delete teams[teamId]
    return persist({
      ...s,
      collab: { ...collab, memberships },
      collabRuntime: { ...(s.collabRuntime ?? { teams: {} }), teams },
    })
  }),
  setCollabRuntimeTeam: (teamId, teamData) => set(s => ({
    ...s,
    collabRuntime: {
      ...(s.collabRuntime ?? { teams: {} }),
      teams: {
        ...(s.collabRuntime?.teams ?? {}),
        [teamId]: teamData,
      },
    },
  })),
  setCollabError: (teamId, message, code = 'generic') => set(s => ({
    ...s,
    collabRuntime: {
      ...(s.collabRuntime ?? { teams: {} }),
      lastError: message ? { teamId, message, code, at: Date.now() } : null,
    },
  })),
  clearCollabError: () => set(s => ({
    ...s,
    collabRuntime: { ...(s.collabRuntime ?? { teams: {} }), lastError: null },
  })),
  clearCollabRuntimeTeam: teamId => set(s => {
    const teams = { ...(s.collabRuntime?.teams ?? {}) }
    delete teams[teamId]
    return {
      ...s,
      collabRuntime: {
        ...(s.collabRuntime ?? { teams: {} }),
        teams,
      },
    }
  }),
  shareNoteToTeam: async (noteId, teamId) => {
    const state = get()
    const note = (state.notes ?? []).find(n => n.id === noteId)
    const membership = (state.collab?.memberships ?? []).find(m => m.teamId === teamId)
    const team = state.collabRuntime?.teams?.[teamId]
    if (!note || !membership || !team) return null
    if (team.syncStatus === 'device-unlinked') return null
    if (team.hostPersonId !== state.collab?.userId && team.membersCanEditShared === false) return null

    const { sharedNoteSchema } = await import('@/lib/collab/noteSchema')
    const { buildSharedNoteFromLocalNote, checkSharedNotesBudget } = await import('@/lib/collab/noteDoc')
    const { updateTeamState } = await import('@/lib/collab/firebase')
    const { classifyCollabError } = await import('@/lib/collab/errors')

    const sharedNote = buildSharedNoteFromLocalNote({
      note,
      schema: sharedNoteSchema(),
      sharedNoteId: nanoid(),
      createdBy: state.collab?.userId ?? null,
    })

    const budget = checkSharedNotesBudget(team.state?.notes, sharedNote)
    if (!budget.withinBudget) {
      get().setCollabError(teamId, 'note-too-large', 'note-too-large')
      return null
    }

    const addNoteToState = teamState => {
      const notes = (teamState?.notes ?? []).filter(n => n?.id !== sharedNote.id)
      if (!checkSharedNotesBudget(notes, sharedNote).withinBudget) throw new Error('note-too-large')
      return { ...teamState, notes: [...notes, sharedNote] }
    }

    const runtimeSnapshot = state.collabRuntime?.teams?.[teamId]
    const noteSnapshot = note
    const sharedNoteId = `shared:${teamId}:${sharedNote.id}`
    get().setCollabRuntimeTeam(teamId, { ...team, state: addNoteToState(team.state ?? {}) })
    set(s => persist({
      ...s,
      notes: (s.notes ?? []).filter(n => n.id !== noteId),
      sharedNoteFolders: note.folderId
        ? { ...(s.sharedNoteFolders ?? {}), [sharedNoteId]: note.folderId }
        : (s.sharedNoteFolders ?? {}),
    }))

    try {
      await updateTeamState({
        config: { apiKey: membership.apiKey, projectId: membership.projectId },
        teamId,
        teamKey: membership.teamKey,
        updater: addNoteToState,
      })
      return { teamId, sharedNoteId: sharedNote.id }
    } catch (err) {
      if (runtimeSnapshot) get().setCollabRuntimeTeam(teamId, runtimeSnapshot)
      set(s => {
        const sharedNoteFolders = { ...(s.sharedNoteFolders ?? {}) }
        delete sharedNoteFolders[sharedNoteId]
        return persist({ ...s, notes: [...(s.notes ?? []), noteSnapshot], sharedNoteFolders })
      })
      get().setCollabError(teamId, err?.message ?? 'Sync failed', classifyCollabError(err))
      return null
    }
  },
  saveLocalCopyOfSharedNote: async (teamId, sharedNoteId) => {
    const state = get()
    const team = state.collabRuntime?.teams?.[teamId]
    const sharedNote = (team?.state?.notes ?? []).find(n => n?.id === sharedNoteId)
    if (!sharedNote) return null

    const { sharedNoteSchema } = await import('@/lib/collab/noteSchema')
    const { buildLocalNoteFromSharedNote } = await import('@/lib/collab/noteDoc')

    const localNoteId = nanoid()
    get().addNote({
      ...buildLocalNoteFromSharedNote({ sharedNote, schema: sharedNoteSchema() }),
      id: localNoteId,
      sharedRef: { teamId, sharedNoteId },
    })
    return localNoteId
  },
  deleteLocalSharedNotesByTeam: teamId => set(s => persist({
    ...s,
    notes: (s.notes ?? []).filter(note => note?.sharedRef?.teamId !== teamId),
  })),
  clearNoteSharedRefByTeam: teamId => set(s => persist({
    ...s,
    notes: (s.notes ?? []).map(note => note?.sharedRef?.teamId === teamId
      ? { ...note, sharedRef: null }
      : note),
  })),
  clearTaskSharedRefByTeam: teamId => set(s => persist({
    ...s,
    tasks: s.tasks.map(task => task?.sharedRef?.teamId === teamId
      ? { ...task, sharedRef: null }
      : task),
  })),
  deleteLocalSharedTasksByTeam: teamId => set(s => persist({
    ...s,
    tasks: s.tasks.filter(task => task?.sharedRef?.teamId !== teamId),
  })),
  setResetSignal: signal => set(s => ({ ...s, resetSignal: signal })),
  setFocusSync: data => set(s => persist({
    ...s,
    focusSync: {
      ...(s.focusSync ?? {
        status: 'paused',
        phase: 'focus',
        startedAt: null,
        totalElapsedBase: 0,
        cycleElapsedBase: 0,
        breakSecsLeftBase: 0,
        activeBreakSource: null,
        updatedAt: 0,
      }),
      ...data,
      updatedAt: Date.now(),
    },
  })),
  addPomodoro: (pomodoro) => set(s => persist({ ...s, pomodoros: [...(s.pomodoros ?? []), pomodoro] })),
  recordFocusTomato: ({ id, focusSecs }) => set(s => {
    const pomodoroSettings = s.settings?.pomodoro ?? {}
    if (pomodoroSettings.enabled !== true || !id) return s
    if ((s.pomodoros ?? []).some(p => String(p.id) === id)) return s
    const tomato = createFocusTomato({ id, focusSecs, trackStats: pomodoroSettings.trackStats === true, createdAt: Date.now() })
    return persist({ ...s, pomodoros: [...(s.pomodoros ?? []), tomato] })
  }),
  clearPomodoros: () => set(s => persist({ ...s, pomodoros: [] })),
  recoverPomodoros: () => set(s => {
    const all = s.pomodoros ?? []
    const periodEntries = getPeriodPomodoros(all, s.settings?.pomodoro?.resetPeriod ?? 'week')
    const { entries, summary } = planPomodoroRecovery(periodEntries, recoveryIntervalSecs(s.settings?.focus), { makeId: nanoid })
    if (!summary.addedCount) return s
    const replaced = new Set(periodEntries)
    return persist({ ...s, pomodoros: [...all.filter(p => !replaced.has(p)), ...entries] })
  }),
  erasePomodoroStats: () => set(s => persist({
    ...s,
    pomodoros: foldPomodoros((s.pomodoros ?? []).map(p => {
      const { focusSecs: _focusSecs, createdAt: _createdAt, day: _day, ...rest } = p
      return rest
    }), () => true),
  })),
  reopenNextSemester: semId => set(s => persist({
    ...s,
    dismissedNextSemester: Object.fromEntries(Object.entries(s.dismissedNextSemester ?? {}).filter(([k]) => k !== semId)),
  })),
  dismissNextSemester: semId => set(s => persist({
    ...s, dismissedNextSemester: { ...(s.dismissedNextSemester ?? {}), [semId]: true }
  })),
  setPresetUpdatedAt: (key, updatedAt) => set(s => persist({
    ...s, presetUpdatedAt: { ...(s.presetUpdatedAt ?? {}), [key]: updatedAt }
  })),
  setSyncBase: syncBase => set(s => persist({ ...s, syncBase })),

  hydrateState: state => set(s => {
    const merged = mergeStateOnHydrate(state, s)
    if (s.dirtiedBeforeHydrate) void forceSaveState(merged)
    return merged
  }),
  markHydrated: () => set(s => {
    if (s.hydrated) return s
    const next = { ...s, hydrated: true, dirtiedBeforeHydrate: undefined }
    if (s.dirtiedBeforeHydrate) void forceSaveState(next)
    return next
  }),

  // --- Import / Export ---
  importData: (data, { preferLocalSettings = true, syncScope = null } = {}) => set(s => {
    const { state, status } = migrateState(data)
    if (status === 'invalid' || status === 'newer') return s
    const remote = normalizeState({ ...state })
    const base = syncBaseFor(s.syncBase, syncScope)
    const next = base ? normalizeState({ ...remote, ...mergeSyncedState(base, s, remote) }) : remote
    const localMemberships = s.collab?.memberships ?? []
    const remoteMemberships = next.collab?.memberships ?? []
    const remoteTeamIds = new Set(remoteMemberships.map(m => m.teamId))
    const localByTeamId = new Map(localMemberships.map(m => [m.teamId, m]))
    // A remote membership can predate the credentials this device holds, so
    // taking it wholesale drops the teamKey and the team decrypts to a locked,
    // empty state. Remote still wins field by field; the connection details
    // only fall back to the local copy when remote has none.
    const mergedMemberships = remoteMemberships.map(remote => {
      const local = localByTeamId.get(remote.teamId)
      if (!local) return remote
      return {
        ...local,
        ...remote,
        teamKey: remote.teamKey ?? local.teamKey ?? null,
        apiKey: remote.apiKey ?? local.apiKey ?? null,
        projectId: remote.projectId ?? local.projectId ?? null,
      }
    })
    const settings = preferLocalSettings && s.hydrated
      ? mergeLocalSettings(base, s.settings, next.settings)
      : next.settings
    const notes = mergeNotesOnImport(s.notes, next.notes)
    // The synced identity wins. Mirroring it into the device cache stops a
    // later store reset from resurrecting a stale id and splitting the member
    // in two on every team.
    const collabUserId = next.collab?.userId ?? s.collab?.userId ?? null
    cacheCollabUserId(collabUserId)
    const aliasPromptedTeamIds = Array.from(new Set([
      ...(s.collab?.aliasPromptedTeamIds ?? []),
      ...(next.collab?.aliasPromptedTeamIds ?? []),
    ]))
    return persist({
      ...next,
      settings,
      notes,
      presetUpdatedAt: latestPresetUpdates(s.presetUpdatedAt, next.presetUpdatedAt),
      collab: {
        ...next.collab,
        userId: collabUserId,
        memberships: [
          ...mergedMemberships,
          ...localMemberships.filter(m => !remoteTeamIds.has(m.teamId)),
        ],
        aliasPromptedTeamIds,
      },
      collabRuntime: s.collabRuntime ?? { teams: {} },
      activeTab: s.activeTab,
      requestedNoteId: s.requestedNoteId,
      scheduleImports: s.scheduleImports,
      syncBase: syncScope ? createSyncBase(syncScope, remote) : s.syncBase,
      ...(syncScope ? { agentRuntime: s.agentRuntime, agentJournal: s.agentJournal } : {}),
      // `hydrated` is transient, so it is absent from the imported state.
      // Without carrying it over, persist() treats the import as pre-hydration
      // and never writes it to disk.
      hydrated: s.hydrated,
    })
  }),

  // --- Previous Semesters ---
  setSemesterFinalGrade: (semId, grade) => set(s => {
    const semGrades = s.grades[semId] ?? {}
    return persist({ ...s, grades: { ...s.grades, [semId]: { ...semGrades, _semesterFinalGrade: grade } } })
  }),
  setCourseAvg: courseAvg => set(s => persist({ ...s, courseAvg })),

  startAgentRun: ({ scope, slot, model }) => {
    const runId = nanoid()
    set(s => persist({
      ...s,
      agentRuntime: {
        runs: { ...(s.agentRuntime?.runs ?? {}), [runId]: createAgentRun({ runId, scope, slot, model }) },
        activeRunId: runId,
      },
    }))
    return runId
  },
  appendAgentOps: (runId, ops) => set(s => {
    const run = s.agentRuntime?.runs?.[runId]
    if (!run) return s
    return persist({
      ...s,
      agentRuntime: {
        ...s.agentRuntime,
        runs: { ...s.agentRuntime.runs, [runId]: appendOpsToRun(run, ops) },
      },
    })
  }),
  setAgentRunStatus: (runId, status) => set(s => {
    const run = s.agentRuntime?.runs?.[runId]
    if (!run) return s
    return persist({
      ...s,
      agentRuntime: {
        ...s.agentRuntime,
        runs: { ...s.agentRuntime.runs, [runId]: withRunStatus(run, status) },
      },
    })
  }),
  commitAgentRun: runId => {
    const run = get().agentRuntime?.runs?.[runId]
    if (!run) return
    for (const op of run.ops) {
      applyAgentOpThroughStoreActions(get, op)
    }
    set(s => {
      const runs = { ...(s.agentRuntime?.runs ?? {}) }
      delete runs[runId]
      const entry = buildJournalEntry({
        run,
        requestCount: run.requestCount ?? 0,
        changeSummary: summarizeAgentRunOps(run.ops),
      })
      return persist({
        ...s,
        agentRuntime: {
          runs,
          activeRunId: s.agentRuntime?.activeRunId === runId ? null : (s.agentRuntime?.activeRunId ?? null),
        },
        agentJournal: pushJournalEntry(s.agentJournal, entry),
      })
    })
  },
  discardAgentRun: runId => set(s => {
    const runs = { ...(s.agentRuntime?.runs ?? {}) }
    delete runs[runId]
    return persist({
      ...s,
      agentRuntime: {
        runs,
        activeRunId: s.agentRuntime?.activeRunId === runId ? null : (s.agentRuntime?.activeRunId ?? null),
      },
    })
  }),
  undoAgentRun: runId => {
    const state = get()
    const journal = state.agentJournal
    if (!isLifoUndoTarget(journal, runId)) return
    const entry = journal.entries.find(e => e.runId === runId)
    if (!entry) return
    if (!isRunUndoable({ inverse: entry.inverse }, state)) {
      set(s => persist({ ...s, agentJournal: markEntryUndoable(s.agentJournal, runId, false) }))
      return
    }
    for (const op of entry.inverse) {
      applyAgentOpThroughStoreActions(get, op)
    }
    set(s => persist({ ...s, agentJournal: removeJournalEntry(s.agentJournal, runId) }))
  },
  clearAgentJournal: () => set(s => persist({ ...s, agentJournal: emptyJournal() })),
}))

const AGENT_OP_ACTIONS_BY_TYPE = {
  task: { create: 'addTask', update: 'updateTask', delete: 'deleteTask' },
  event: { create: 'addEvent', update: 'updateEvent', delete: 'deleteEvent' },
  note: { create: 'addNote', update: 'updateNote', delete: 'deleteNote' },
  habit: { create: 'addHabit', update: 'updateHabit', delete: 'deleteHabit' },
  class: { create: 'addClass', update: 'updateClass', delete: 'deleteClass' },
}

function focusSecsNow() {
  return Math.floor(Date.now() / 1000)
}

const FOCUS_CONTROL_HANDLERS = {
  start: actions => actions.setFocusSync({
    status: 'started',
    phase: 'focus',
    startedAt: focusSecsNow(),
    totalElapsedBase: 0,
    cycleElapsedBase: 0,
    breakSecsLeftBase: 0,
    activeBreakSource: null,
  }),
  pause: actions => {
    const sync = actions.focusSync ?? {}
    if (sync.status !== 'started' || sync.startedAt == null) return
    const elapsed = Math.max(0, focusSecsNow() - sync.startedAt)
    if (sync.phase === 'break') {
      actions.setFocusSync({
        status: 'paused',
        startedAt: null,
        breakSecsLeftBase: Math.max(0, (sync.breakSecsLeftBase ?? 0) - elapsed),
      })
      return
    }
    actions.setFocusSync({
      status: 'paused',
      startedAt: null,
      totalElapsedBase: (sync.totalElapsedBase ?? 0) + elapsed,
      cycleElapsedBase: (sync.cycleElapsedBase ?? 0) + elapsed,
    })
  },
  resume: actions => {
    if (actions.focusSync?.status === 'started') return
    actions.setFocusSync({ status: 'started', startedAt: focusSecsNow() })
  },
  reset: actions => actions.setFocusSync({
    status: 'paused',
    phase: 'focus',
    startedAt: null,
    totalElapsedBase: 0,
    cycleElapsedBase: 0,
    breakSecsLeftBase: 0,
    activeBreakSource: null,
  }),
  skipBreak: actions => {
    const sync = actions.focusSync ?? {}
    if (sync.phase !== 'break') return
    const resetMode = actions.settings?.focus?.intervalResetMode ?? 'reset'
    actions.setFocusSync({
      phase: 'focus',
      startedAt: sync.status === 'started' ? focusSecsNow() : null,
      cycleElapsedBase: 0,
      totalElapsedBase: resetMode === 'continue' ? (sync.totalElapsedBase ?? 0) : 0,
      breakSecsLeftBase: 0,
      activeBreakSource: null,
    })
  },
}

function classSemesterId(get, classId) {
  return get().classes.find(c => c.id === classId)?.semesterId ?? null
}

function findGradeComponent(get, componentId) {
  const grades = get().grades ?? {}
  for (const [semId, semGrades] of Object.entries(grades)) {
    for (const [classId, classGrades] of Object.entries(semGrades ?? {})) {
      const component = (classGrades?.components ?? []).find(c => c.id === componentId)
      if (component) return { semId, classId, component, classGrades }
    }
  }
  return null
}

function applyGradeComponentOp(get, op) {
  const actions = get()
  const targetId = op.type === 'create' ? op.id : op.targetId

  if (op.type === 'create') {
    const { classId, targetGrade, ...fields } = op.entity ?? {}
    if (!classId) return
    const semId = classSemesterId(get, classId)
    const semGrades = actions.grades?.[semId] ?? {}
    const classGrades = semGrades[classId] ?? { components: [], targetGrade: 9.5 }
    actions.setGradeComponents(semId, classId, [...classGrades.components, { id: targetId, ...fields }])
    if (targetGrade !== undefined) actions.setTargetGrade(semId, classId, targetGrade)
    return
  }

  const found = findGradeComponent(get, targetId)
  if (!found) return
  const { semId, classId, classGrades } = found

  if (op.type === 'update') {
    const { targetGrade, ...fields } = op.patch ?? {}
    if (Object.keys(fields).length) {
      actions.setGradeComponents(semId, classId, classGrades.components.map(c => (
        c.id === targetId ? { ...c, ...fields } : c
      )))
    }
    if (targetGrade !== undefined) actions.setTargetGrade(semId, classId, targetGrade)
    return
  }

  if (op.type === 'delete') {
    actions.setGradeComponents(semId, classId, classGrades.components.filter(c => c.id !== targetId))
  }
}

function applyFocusControlOp(get, op) {
  const actions = get()
  const action = op.entity?.action
  if (!FOCUS_CONTROL_HANDLERS[action]) return
  FOCUS_CONTROL_HANDLERS[action](actions)
}

function applyNotificationControlOp(get, op) {
  const actions = get()
  const { action, id, title, body, delayMinutes } = op.entity ?? {}
  if (action === 'dismissToast') { actions.dismissNotificationToast(id); return }
  if (action === 'dismissAlert') { actions.dismissActiveNotificationAlert(); return }
  if (action === 'clearUnread') { actions.clearUnreadNotification(id); return }
  if (action === 'clearAllUnread') { actions.clearAllUnreadNotifications(); return }
  if (action === 'createReminder') {
    const delayMs = Number.isFinite(delayMinutes) ? delayMinutes * 60 * 1000 : 0
    actions.queueNotification({
      id: nanoid(),
      tag: null,
      source: 'ai',
      title: title ?? '',
      body: body ?? '',
      createdAt: Date.now() + delayMs,
    }, actions.settings?.notifications?.intrusiveness ?? 'toast')
  }
}

function applyUpdateSafeSettingsOp(get, op) {
  const actions = get()
  const fields = op.entity ?? {}
  if (!Object.keys(fields).length) return
  actions.updateSettings(fields)
}

function applyAgentOpThroughStoreActions(get, op) {
  const actions = get()
  const entityType = op.entityType
  const targetId = op.type === 'create' ? op.id : op.targetId

  if (entityType === 'gradeComponent') { applyGradeComponentOp(get, op); return }
  if (entityType === 'focusControl') { applyFocusControlOp(get, op); return }
  if (entityType === 'notificationControl') { applyNotificationControlOp(get, op); return }
  if (entityType === 'updateSafeSettings') { applyUpdateSafeSettingsOp(get, op); return }

  if (entityType === 'folder') {
    if (op.type === 'create') { actions.addNoteFolder(op.entity?.name, op.entity?.parentId ?? null); return }
    if (op.type === 'delete') { actions.deleteNoteFolder(targetId); return }
    if (op.type === 'update') {
      if ('name' in (op.patch ?? {})) actions.renameNoteFolder(targetId, op.patch.name)
      if ('parentId' in (op.patch ?? {})) actions.moveNoteFolder(targetId, op.patch.parentId)
      return
    }
    return
  }

  if (entityType === 'kanbanCard') {
    const semId = op.type === 'create'
      ? (op.entity?.semesterId ?? FREE_BOARD_ID)
      : (op.patch?.semesterId ?? FREE_BOARD_ID)
    if (op.type === 'create') {
      const { columnId, order, checklist, ...rest } = op.entity ?? {}
      actions.addTask({
        id: targetId,
        semesterId: semId === FREE_BOARD_ID ? null : semId,
        ...rest,
        views: { list: false, kanban: true, calendar: false },
        kanban: { columnId: columnId ?? null, order: order ?? 0, checklist: checklist ?? [] },
      })
      return
    }
    if (op.type === 'update') { actions.updateKanbanCard(semId, targetId, op.patch ?? {}); return }
    if (op.type === 'delete') { actions.deleteKanbanCard(semId, targetId); return }
    return
  }

  const map = AGENT_OP_ACTIONS_BY_TYPE[entityType]
  if (!map) return
  if (op.type === 'create') { actions[map.create]({ id: targetId, ...op.entity }); return }
  if (op.type === 'update') { actions[map.update](targetId, op.patch ?? {}); return }
  if (op.type === 'delete') { actions[map.delete](targetId); return }
}

function summarizeAgentRunOps(ops) {
  const summary = {}
  const seen = {}
  for (const op of ops ?? []) {
    const key = `${op.entityType}:${op.type}`
    const id = op.targetId ?? op.id
    if (id) {
      if (!seen[key]) seen[key] = new Set()
      if (seen[key].has(id)) continue
      seen[key].add(id)
    }
    summary[key] = (summary[key] ?? 0) + 1
  }
  return summary
}

function persist(state) {
  if (!state.hydrated) return { ...state, dirtiedBeforeHydrate: true }
  saveState(state)
  return state
}
