export const FACE_COUNT = 5
export const TOMATO_RADIUS = 28
export const GRAVITY = 800
export const DAMPING = 0.55
export const FRICTION = 0.82

export const POMODORO_UNITS_MAX = 120
export const LEGACY_FULL_PCT_UNITS = 2.5
export const MAX_TOMATO_SCALE = 5
export const WEEK_STARTS_ON = 0

const POMODORO_AGGREGATE_ID = 'pomodoro-aggregate'

export function aggregateIdFor(day) {
  return day ? `${POMODORO_AGGREGATE_ID}:${day}` : POMODORO_AGGREGATE_ID
}

export function isPomodoroAggregate(pomodoro) {
  return pomodoro?.kind === 'aggregate'
}

export function withAggregateId(pomodoro) {
  if (!isPomodoroAggregate(pomodoro)) return pomodoro
  const id = aggregateIdFor(pomodoro.day)
  return pomodoro.id === id ? pomodoro : { ...pomodoro, id }
}

export function sizeFromPct(pct) {
  const raw = Math.max(0, Number.isFinite(pct) ? pct : 0)
  // Backward compatibility: legacy pct was 0..1 where 1 == 2.5 new units.
  const units = raw <= 1 ? raw * LEGACY_FULL_PCT_UNITS : raw
  const clampedUnits = Math.min(POMODORO_UNITS_MAX, Math.max(0, units))

  const baseMinSize = 20
  const baseFullSize = 56
  const maxSize = Math.round(baseFullSize * MAX_TOMATO_SCALE)

  if (clampedUnits <= LEGACY_FULL_PCT_UNITS) {
    const t = clampedUnits / LEGACY_FULL_PCT_UNITS
    return Math.round(baseMinSize + t * (baseFullSize - baseMinSize))
  }

  const t = (clampedUnits - LEGACY_FULL_PCT_UNITS) / (POMODORO_UNITS_MAX - LEGACY_FULL_PCT_UNITS)
  return Math.round(baseFullSize + t * (maxSize - baseFullSize))
}

export function growthFromSecs(secs) {
  // New unit system: 2.5 units for a 25 minute pomodoro (minutes / 10).
  return Math.min(POMODORO_UNITS_MAX, Math.max(0, secs) / 600)
}

// 1 unit = 10 minutes. `getPomodoroFocusSecs` adds a 1s sentinel on top of this
// so aggregates can subtract their counts back out; storage compaction cannot.
export function pomodoroFocusSecsRaw(pomodoro) {
  if (typeof pomodoro?.focusSecs === 'number' && Number.isFinite(pomodoro.focusSecs)) {
    return Math.max(0, pomodoro.focusSecs)
  }
  const pctRaw = Number.isFinite(pomodoro?.pct) ? pomodoro.pct : (pomodoro?.abandoned ? 0 : LEGACY_FULL_PCT_UNITS)
  const units = pctRaw <= 1 ? pctRaw * LEGACY_FULL_PCT_UNITS : pctRaw
  return Math.round(Math.min(POMODORO_UNITS_MAX, Math.max(0, units)) * 600)
}

export function getPomodoroFocusSecs(pomodoro) {
  if (isPomodoroAggregate(pomodoro)) {
    const completed = Math.max(0, Number(pomodoro?.completedCount) || 0)
    const abandoned = Math.max(0, Number(pomodoro?.abandonedCount) || 0)
    const baseFocus = Math.max(0, Number(pomodoro?.focusSecs) || 0)
    return baseFocus + completed + abandoned
  }

  if (typeof pomodoro?.focusSecs === 'number' && Number.isFinite(pomodoro.focusSecs)) {
    return Math.max(0, pomodoro.focusSecs) + 1
  }

  return pomodoroFocusSecsRaw(pomodoro) + 1
}

export function getPomodoroCompletedCount(pomodoro) {
  if (isPomodoroAggregate(pomodoro)) {
    return Math.max(0, Number(pomodoro?.completedCount) || 0)
  }
  return pomodoro?.abandoned ? 0 : 1
}

export function getPomodoroAbandonedCount(pomodoro) {
  if (isPomodoroAggregate(pomodoro)) {
    return Math.max(0, Number(pomodoro?.abandonedCount) || 0)
  }
  return pomodoro?.abandoned ? 1 : 0
}

export function colorFromPct(pct) {
  const clamped = Math.min(1, Math.max(0, pct ?? 0))
  const green = [34, 197, 94]
  const yellow = [234, 179, 8]
  const red = [220, 52, 52]
  const lerp = (a, b, t) => Math.round(a + (b - a) * t)

  if (clamped <= 0.5) {
    const t = clamped / 0.5
    return `rgb(${lerp(green[0], yellow[0], t)},${lerp(green[1], yellow[1], t)},${lerp(green[2], yellow[2], t)})`
  }

  const t = (clamped - 0.5) / 0.5
  return `rgb(${lerp(yellow[0], red[0], t)},${lerp(yellow[1], red[1], t)},${lerp(yellow[2], red[2], t)})`
}

export function startOfWeekLocal(ts, weekStartsOn = WEEK_STARTS_ON) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = (day - weekStartsOn + 7) % 7
  d.setDate(d.getDate() - diff)
  return d.getTime()
}

export function getPeriodStart(period) {
  const now = new Date()
  if (period === 'day') return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (period === 'week') {
    return startOfWeekLocal(now.getTime())
  }
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  return 0
}

function dayStart(day) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date).getTime()
}

export function getPomodoroTimestamp(pomodoro) {
  if (isPomodoroAggregate(pomodoro)) return pomodoro.day ? dayStart(pomodoro.day) : 0

  if (typeof pomodoro?.createdAt === 'number' && Number.isFinite(pomodoro.createdAt)) {
    return pomodoro.createdAt
  }

  if (typeof pomodoro?.createdAt === 'string') {
    const parsed = Date.parse(pomodoro.createdAt)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }

  if (pomodoro?.createdAt instanceof Date) {
    const parsed = pomodoro.createdAt.getTime()
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }

  // Older entries may only have numeric ids; recover timestamp when possible.
  const idNum = Number.parseFloat(String(pomodoro?.id ?? ''))
  if (Number.isFinite(idNum) && idNum > 0) return idNum

  return 0
}

export function fmtDuration(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function getPeriodPomodoros(pomodoros, period) {
  if (period === 'semester') return pomodoros
  const start = getPeriodStart(period)
  return pomodoros.filter(p => getPomodoroTimestamp(p) >= start)
}

export function getPrevPeriodPomodoros(pomodoros, period) {
  if (period === 'semester') return []
  const now = getPeriodStart(period)
  let prev
  if (period === 'day') prev = addDaysLocal(now, -1)
  else if (period === 'week') prev = addDaysLocal(now, -DAYS_PER_WEEK)
  else prev = new Date(new Date(now).setMonth(new Date(now).getMonth() - 1)).getTime()
  return pomodoros.filter(p => {
    const ts = getPomodoroTimestamp(p)
    return ts >= prev && ts < now
  })
}

function startOfDayLocal(ts) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function getPomodoroStreaks(pomodoros) {
  const completedDays = new Set(
    pomodoros
      .filter(p => getPomodoroCompletedCount(p) > 0)
      .map(getPomodoroTimestamp)
      .filter(ts => ts > 0)
      .map(startOfDayLocal)
  )

  if (completedDays.size === 0) return { current: 0, best: 0 }

  const sortedDays = [...completedDays].sort((a, b) => a - b)

  let best = 1
  let run = 1
  for (let i = 1; i < sortedDays.length; i++) {
    const gapDays = Math.round((sortedDays[i] - sortedDays[i - 1]) / 86400000)
    run = gapDays === 1 ? run + 1 : 1
    if (run > best) best = run
  }

  const today = startOfDayLocal(Date.now())
  const yesterday = today - 86400000
  const mostRecent = sortedDays[sortedDays.length - 1]

  let current = 0
  if (mostRecent === today || mostRecent === yesterday) {
    current = 1
    for (let i = sortedDays.length - 1; i > 0; i--) {
      const gapDays = Math.round((sortedDays[i] - sortedDays[i - 1]) / 86400000)
      if (gapDays === 1) current += 1
      else break
    }
  }

  return { current, best }
}

const DAYS_PER_WEEK = 7
const RECENT_WEEKS = 6

function addDaysLocal(ts, days) {
  const d = new Date(ts)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

function addFocus(totals, key, pomodoro) {
  totals.set(key, (totals.get(key) ?? 0) + getPomodoroFocusSecs(pomodoro))
}

export function getWeeklyFocus(pomodoros, now) {
  const secsByDay = new Map()
  const secsByWeek = new Map()
  pomodoros.forEach(pomodoro => {
    const ts = getPomodoroTimestamp(pomodoro)
    if (!ts) return
    addFocus(secsByDay, startOfDayLocal(ts), pomodoro)
    addFocus(secsByWeek, startOfWeekLocal(ts), pomodoro)
  })

  const thisWeek = startOfWeekLocal(now)
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, i) => {
    const dayTs = addDaysLocal(thisWeek, i)
    return { dayTs, secs: secsByDay.get(dayTs) ?? 0 }
  })
  const weeks = [...secsByWeek.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, RECENT_WEEKS)
    .map(([weekTs, totalSecs]) => ({ weekTs, totalSecs, avgDaySecs: Math.round(totalSecs / DAYS_PER_WEEK) }))
  return { days, weeks }
}

export function summarizePomodoros(pomodoros) {
  return pomodoros.reduce((totals, pomodoro) => ({
    completed: totals.completed + getPomodoroCompletedCount(pomodoro),
    abandoned: totals.abandoned + getPomodoroAbandonedCount(pomodoro),
    focusSecs: totals.focusSecs + getPomodoroFocusSecs(pomodoro),
  }), { completed: 0, abandoned: 0, focusSecs: 0 })
}

export function periodDayCount(period, pomodoros, now) {
  if (period === 'day') return 1
  if (period === 'week') return DAYS_PER_WEEK
  if (period === 'month') return new Date(now).getDate()
  const first = Math.min(now, ...pomodoros.map(getPomodoroTimestamp).filter(ts => ts > 0))
  return Math.round((startOfDayLocal(now) - startOfDayLocal(first)) / 86400000) + 1
}

export function getMonthlyTrend(pomodoros, months = 6) {
  const now = new Date()
  const buckets = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    buckets.push({ monthTs: d.getTime(), year: d.getFullYear(), month: d.getMonth(), secs: 0, completed: 0 })
  }

  pomodoros.forEach(p => {
    const ts = getPomodoroTimestamp(p)
    if (!ts) return
    const d = new Date(ts)
    const bucket = buckets.find(b => b.year === d.getFullYear() && b.month === d.getMonth())
    if (!bucket) return
    bucket.secs += getPomodoroFocusSecs(p)
    bucket.completed += getPomodoroCompletedCount(p)
  })

  return buckets
}
