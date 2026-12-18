import { describe, it, expect } from 'vitest'
import { en } from '../../../src/lib/strings/en.js'
import { pt } from '../../../src/lib/strings/pt.js'
import { es } from '../../../src/lib/strings/es.js'
import { de } from '../../../src/lib/strings/de.js'
import { fr } from '../../../src/lib/strings/fr.js'
import { cs } from '../../../src/lib/strings/cs.js'
import { af } from '../../../src/lib/strings/af.js'
import { pirate } from '../../../src/lib/strings/pirate.js'
import { HIDDEN_LANG_CODES } from '../../../src/lib/langs.js'

const LOCALES = { pt, es, de, fr, cs, af, pirate }
const REFERENCE = Object.keys(en).sort()

const IN_TRANSLATION = new Set(HIDDEN_LANG_CODES)

const NOTES_EDITOR_KEYS = [
  'notesBold', 'notesItalic', 'notesStrike',
  'notesHeading1', 'notesHeading2', 'notesHeading3',
  'notesBulletList', 'notesOrderedList', 'notesTaskList',
  'notesQuote', 'notesInsertTable', 'notesCodeBlock', 'notesDivider',
  'notesAddLink', 'notesRemoveLink',
  'notesTextColor', 'notesColorReset',
  'notesTextSize', 'notesFont', 'notesFontSans', 'notesFontSerif', 'notesFontMono',
  'notesBlockStyle', 'notesUnderline', 'notesHighlight', 'notesHighlightNone',
  'notesAlign', 'notesAlignLeft', 'notesAlignCenter', 'notesAlignRight', 'notesAlignJustify',
  'notesClearFormatting', 'notesSlashHint', 'notesSlashEmpty',
  'notesTableRowAbove', 'notesTableRowBelow', 'notesTableColumnLeft', 'notesTableColumnRight',
  'notesTableHeaderRow', 'notesTableMerge', 'notesTableSplit',
  'notesTableDeleteRow', 'notesTableDeleteColumn', 'notesTableDelete',
  'notesUndo', 'notesRedo',
  'notesViewList', 'notesViewMosaic',
  'notesMathEnable', 'notesMathEnableDesc',
]

const POMODORO_KEYS = [
  'pomodoroMode', 'pomodoroModeDesc', 'pomodoroResetPeriod',
  'pomodoroResetDay', 'pomodoroResetWeek', 'pomodoroResetMonth', 'pomodoroResetSemester',
  'pomodoroTrackPeriodStats', 'pomodoroShowAbandoned', 'pomodoroShowPeriodPomodoros', 'pomodoroShowOverlay',
  'pomodoroStatsTitle', 'pomodoroTotal', 'pomodoroAbandoned', 'pomodoroFocusTime',
  'pomodoroPeriodTotal', 'pomodoroPeriodFocus', 'pomodoroVsSinceLast', 'pomodoroAllTime',
  'pomodoroTotalTimeLabel', 'pomodoroClose', 'pomodoroEraseStats',
  'pomodoroEraseStatsTitle', 'pomodoroEraseStatsDesc', 'pomodoroGraceCancel',
  'pomodoroStreakTitle', 'pomodoroCurrentStreak', 'pomodoroBestStreak',
  'pomodoroTrendTitle', 'pomodoroTrendNoData', 'pomodoroCopySummary', 'pomodoroCopiedSummary',
  'focusNotifTitle', 'focusNotifBreakBody', 'focusNotifFocusBody', 'focusNotifTimerBody',
  'pomodoroRequireFocus',
  'tasksNotifTitle', 'taskReminderTitle',
]

const CALENDAR_NOTE_KEYS = ['calendarCreateNote', 'calendarOpenNote', 'notesCalendarLink', 'notesCalendarLinkDesc']

const SCHEDULE_IMPORT_KEYS = [
  'scheduleImportTitle', 'scheduleImportDesc', 'scheduleImportPick', 'scheduleImportError',
  'scheduleImportRepeatLabel', 'scheduleImportEveryWeek', 'scheduleImportThisWeek',
  'scheduleImportPreview', 'scheduleImportConfirm',
  'scheduleImportTitleField', 'scheduleImportNoteField',
  'scheduleImportHistory', 'scheduleImportUndo',
  'calendarNowColor', 'calendarNowColorDesc', 'calendarColors',
]

const EISENHOWER_KEYS = [
  'eisenhower', 'eisenhowerEnableDesc',
  'eisenhowerDoNow', 'eisenhowerSchedule', 'eisenhowerDelegate', 'eisenhowerEliminate',
  'eisenhowerUnsorted', 'eisenhowerUnsortedEmpty', 'eisenhowerEmpty',
  'eisenhowerAddTask', 'eisenhowerCustomize', 'eisenhowerResetDefaults',
  'eisenhowerCleanDone', 'eisenhowerCleanDoneTitle', 'eisenhowerCleanDoneDesc',
]

const HABITS_KEYS = [
  'habits', 'habitsEnableDesc', 'habitsEmpty',
  'habitAdd', 'habitEdit', 'habitTitleLabel', 'habitTitlePlaceholder',
  'habitCadenceLabel', 'habitCadenceDesc',
  'habitCadenceDaily', 'habitCadence2Days', 'habitCadence3Days', 'habitCadenceWeekly', 'habitCadenceMonthly',
  'habitCadenceCustom', 'habitWeekdaysLabel', 'habitWeekdaysDesc', 'habitRestDay',
  'habitRequireNote', 'habitRequireNoteDesc', 'habitColor',
  'habitClickPrompt', 'habitDoneForNow', 'habitNotePrompt', 'habitNotePlaceholder',
  'habitSeeProgress', 'habitUndoToday', 'habitDelete', 'habitDeleteTitle', 'habitDeleteDesc',
  'habitCurrentStreak', 'habitBestStreak', 'habitTotalCheckIns', 'habitCompletionRate', 'habitNotesTitle',
  'habitToneLabel', 'habitToneDesc', 'habitTonePurpose', 'habitToneWarm', 'habitToneUpbeat',
  'habitToneGame', 'habitToneRandom', 'habitToneCustom', 'habitToneCustomPlaceholder',
  'habitTargetLabel', 'habitTargetDesc', 'habitTargetEndless', 'habitTargetCount', 'habitTargetDate',
  'habitTargetCountPlaceholder', 'habitTargetReached',
]

const ONBOARDING_SEARCH_CLI_PREFIXES = ['ob', 'settingsSearch', 'qa', 'cli']
const NEW_FLOW_KEYS = Object.keys(en).filter(key => ONBOARDING_SEARCH_CLI_PREFIXES.some(prefix => key.startsWith(prefix) && /[A-Z]/.test(key[prefix.length] ?? '')))
const NEW_FLOW_SHARED_WITH_ENGLISH = new Set(['obStepApps', 'obStepDates', 'obProfileStudent', 'obStepTour'])

const HABIT_TONE_KEYS = ['purpose', 'warm', 'upbeat', 'game']
const HABIT_MILESTONE_KEYS = ['day1', 'early', 'week', 'month', 'daily', 'rescue']

const REMINDER_KEYS = [
  'defaultTabLabel', 'defaultTabDesc', 'defaultTabLast',
  'taskReminderOffsetsLabel', 'taskReminderOffsetsDesc',
  'taskReminderTimeLabel', 'taskReminderTimeDesc', 'taskReminderAddOffset',
]

function shapeOf(value) {
  if (typeof value === 'function') return 'function'
  if (Array.isArray(value)) return 'array'
  return 'value'
}

const QUICK_ACTION_WORD_KEYS = [
  'quickActionTaskWords', 'quickActionTaskWordsPlural',
  'quickActionEventWords', 'quickActionEventWordsPlural',
  'quickActionCardWords', 'quickActionCardWordsPlural',
  'quickActionBoardWords', 'quickActionAddWords', 'quickActionAndWords',
  'quickActionForWords', 'quickActionOnWords',
  'quickActionRespectivelyWords', 'quickActionOrdinalWords',
]

const MAY_BE_EMPTY = new Set(['quickActionArticleWords'])

describe('no locale defines an unexpected key', () => {
  Object.entries(LOCALES).forEach(([name, strings]) => {
    it(`${name} has no orphan keys`, () => {
      const orphans = Object.keys(strings).filter(key => !(key in en))
      expect(orphans).toEqual([])
    })
  })
})

describe('parser-facing quick action words are defined everywhere', () => {
  Object.entries({ en, ...LOCALES }).forEach(([name, strings]) => {
    it(`${name} defines every quick action word list`, () => {
      const broken = [...QUICK_ACTION_WORD_KEYS, ...MAY_BE_EMPTY].filter(key => {
        const value = strings[key]
        if (!Array.isArray(value)) return true
        return !MAY_BE_EMPTY.has(key) && value.length === 0
      })
      expect(broken).toEqual([])
    })
  })
})

describe('every locale keeps the English value shape', () => {
  Object.entries(LOCALES).forEach(([name, strings]) => {
    it(`${name} matches function and array keys`, () => {
      const mismatched = REFERENCE
        .filter(key => key in strings)
        .filter(key => shapeOf(en[key]) !== shapeOf(strings[key]))
      expect(mismatched).toEqual([])
    })
  })
})

describe('pomodoro and eisenhower strings are defined everywhere', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .forEach(([name, strings]) => {
      it(`${name} defines every pomodoro and eisenhower key`, () => {
        const missing = [...POMODORO_KEYS, ...EISENHOWER_KEYS, ...CALENDAR_NOTE_KEYS, ...SCHEDULE_IMPORT_KEYS]
          .filter(key => typeof strings[key] !== 'string' || !strings[key].trim())
        expect(missing).toEqual([])
      })
    })
})

const SHARED_WITH_ENGLISH = new Set([
  'pomodoro', 'pomodoroInsightsPerDaySuffix', 'pomodoroStreakDaySuffix',
  'eisenhowerCustomize', 'eisenhowerAddTask', 'eisenhowerCleanDone',
  'eisenhowerCleanDoneTitle', 'eisenhowerCleanDoneDesc',
  'eisenhowerEnableDesc', 'eisenhowerDoNow', 'eisenhowerSchedule', 'eisenhowerDelegate',
  'eisenhowerEliminate', 'eisenhowerUnsorted', 'eisenhowerUnsortedEmpty', 'eisenhowerEmpty',
  'eisenhowerResetDefaults', 'taskReminderTitle',
  'habitColor', 'habitNotesTitle',
])

describe('pomodoro and eisenhower strings are actually translated', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .forEach(([name, strings]) => {
      it(`${name} does not copy English verbatim`, () => {
        const copied = [...POMODORO_KEYS, ...EISENHOWER_KEYS]
          .filter(key => !SHARED_WITH_ENGLISH.has(key))
          .filter(key => typeof en[key] === 'string' && en[key] === strings[key])
        expect(copied).toEqual([])
      })
    })
})

describe('habits and reminder strings are defined everywhere', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .forEach(([name, strings]) => {
      it(`${name} defines every habits and reminder key`, () => {
        const missing = [...HABITS_KEYS, ...REMINDER_KEYS]
          .filter(key => typeof strings[key] !== 'string' || !strings[key].trim())
        expect(missing).toEqual([])
      })
    })
})

describe('habits and reminder strings are actually translated', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .filter(([name]) => name !== 'pirate')
    .forEach(([name, strings]) => {
      it(`${name} does not copy English verbatim`, () => {
        const copied = [...HABITS_KEYS, ...REMINDER_KEYS]
          .filter(key => !SHARED_WITH_ENGLISH.has(key))
          .filter(key => typeof en[key] === 'string' && en[key] === strings[key])
        expect(copied).toEqual([])
      })
    })
})

describe('habit encouragement messages are complete everywhere', () => {
  Object.entries({ en, ...LOCALES }).forEach(([name, strings]) => {
    it(`${name} defines every tone and milestone`, () => {
      const missing = []
      for (const tone of HABIT_TONE_KEYS) {
        const set = strings.habitMessages?.[tone]
        if (!set) { missing.push(tone); continue }
        for (const milestone of HABIT_MILESTONE_KEYS) {
          if (typeof set[milestone] !== 'string' || !set[milestone].trim()) {
            missing.push(`${tone}.${milestone}`)
          }
        }
      }
      expect(missing).toEqual([])
    })
  })
})

describe('notes editor strings are translated everywhere', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .forEach(([name, strings]) => {
      it(`${name} defines every notes editor key`, () => {
        const missing = NOTES_EDITOR_KEYS.filter(key => typeof strings[key] !== 'string' || !strings[key].trim())
        expect(missing).toEqual([])
      })
    })
})

describe('onboarding, settings search, quick action and cli strings', () => {
  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name))
    .forEach(([name, strings]) => {
      it(`${name} defines every key`, () => {
        const missing = NEW_FLOW_KEYS.filter(key => !(key in strings))
        expect(missing).toEqual([])
      })
    })

  Object.entries(LOCALES)
    .filter(([name]) => !IN_TRANSLATION.has(name) && name !== 'pirate')
    .forEach(([name, strings]) => {
      it(`${name} does not copy English verbatim`, () => {
        const copied = NEW_FLOW_KEYS
          .filter(key => !NEW_FLOW_SHARED_WITH_ENGLISH.has(key))
          .filter(key => typeof en[key] === 'string' && en[key] === strings[key])
        expect(copied).toEqual([])
      })
    })
})

