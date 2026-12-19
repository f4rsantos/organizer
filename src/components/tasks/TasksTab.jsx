import { useState, useEffect, useRef } from "react";
import { PageHeading } from '@/components/common/PageHeading'
import { fireConfetti } from "@/lib/confetti";
import { useStore } from "@/store/useStore";
import { useStrings } from "@/lib/strings";
import { useWeekContext } from "@/hooks/useWeekContext";
import { useTaskProgress } from "@/hooks/useTaskProgress";
import { useMergedTasks } from '@/hooks/useMergedTasks'
import { SvgProgressWheel } from "@/components/common/SvgProgressWheel";
import { WeekSelector } from "./WeekSelector";
import { ClassSection } from "./ClassSection";
import { AddTaskButton } from "./AddTaskButton";
import { TaskAlertsPanel } from './TaskAlertsPanel'
import { SwipePager } from "@/components/calendar/SwipePager";
import { ListChecks } from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

function ClassRing({ groups, byClass }) {
  const withTasks = groups.filter((g) => g.tasks.length > 0);
  if (withTasks.length === 0) return null;

  return (
    <div className="flex gap-3 justify-center flex-wrap md:hidden">
      {withTasks.map(({ cls }) => (
        <div key={cls.id} className="flex flex-col items-center gap-1">
          <SvgProgressWheel
            pct={byClass[cls.id] ?? 0}
            size={56}
            strokeWidth={5}
          />
          <span
            className="text-xs text-muted-foreground max-w-[60px] truncate text-center"
            style={{ color: cls.color }}
          >
            {cls.name}
          </span>
        </div>
      ))}
    </div>
  );
}

function weekWheelLabel(allDone, overall, t) {
  return allDone ? t.timeToRelax : `${Math.round(overall * 100)}% ${t.done}`;
}

function MobileWeekPage({ week, currentWeek, activeSemesterId, classes, semesterTasks, weekDateBounds, renderWeekSelector, t }) {
  const { overall, byClass, groups } = useTaskProgress(
    activeSemesterId,
    classes,
    week,
    semesterTasks,
    weekDateBounds ? weekDateBounds(week) : null,
    currentWeek,
  );
  const allDone = overall >= 1 && groups.some((g) => g.tasks.length > 0);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-5 p-4 pt-2 pb-24">
      <div className="grid justify-items-center gap-1">
        <SvgProgressWheel
          pct={overall}
          size={160}
          strokeWidth={14}
          celebrate
          label={weekWheelLabel(allDone, overall, t)}
        />
        {renderWeekSelector(week)}
      </div>
      <ClassRing groups={groups} byClass={byClass} />
      <div className="space-y-3">
        {groups
          .filter((g) => g.tasks.length > 0 || g.cls.id !== "other")
          .map(({ cls, tasks }) => (
            <ClassSection
              key={cls.id}
              cls={cls}
              tasks={tasks}
              ratio={byClass[cls.id] ?? 0}
            />
          ))}
      </div>
    </div>
  );
}

function DesktopLayout({ overall, allDone, groups, byClass, t, weekSelector, onPrevWeek, onNextWeek, canPrevWeek, canNextWeek }) {
  const visibleGroups = groups.filter(
    (g) => g.tasks.length > 0 || g.cls.id !== "other",
  );
  const half = Math.ceil(visibleGroups.length / 2);
  const left = visibleGroups.slice(0, half);
  const right = visibleGroups.slice(half);

  const wheelRef = useRef({ dx: 0, t: 0 });
  const handleWheel = (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    const acc = wheelRef.current;
    if (now - acc.t > 400) acc.dx = 0;
    acc.t = now;
    acc.dx += e.deltaX;
    const THRESHOLD = 60;
    if (acc.dx > THRESHOLD) {
      acc.dx = 0;
      if (canNextWeek) onNextWeek?.();
    } else if (acc.dx < -THRESHOLD) {
      acc.dx = 0;
      if (canPrevWeek) onPrevWeek?.();
    }
  };

  return (
    <div className="hidden md:flex flex-1 overflow-hidden items-center gap-8 p-8" onWheel={handleWheel}>
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 max-h-full">
        {left.map(({ cls, tasks }) => (
          <ClassSection
            key={cls.id}
            cls={cls}
            tasks={tasks}
            ratio={byClass[cls.id] ?? 0}
          />
        ))}
      </div>

      <div className="grid shrink-0 justify-items-center gap-2">
        <SvgProgressWheel
          pct={overall}
          size={220}
          strokeWidth={18}
          celebrate
          label={weekWheelLabel(allDone, overall, t)}
        />
        {weekSelector}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 max-h-full">
        {right.map(({ cls, tasks }) => (
          <ClassSection
            key={cls.id}
            cls={cls}
            tasks={tasks}
            ratio={byClass[cls.id] ?? 0}
          />
        ))}
      </div>
    </div>
  );
}

export function TasksTab() {
  const { mode, semester, currentWeek, weekCount, weekDateRange, weekDateBounds, dateToWeek } = useWeekContext();
  const noneMode = mode === "none";
  const storeActiveSemesterId = useStore((s) => s.activeSemesterId);
  const activeSemesterId = noneMode ? null : storeActiveSemesterId;
  const allClasses = useStore((s) => s.classes);
  const classes = allClasses.filter((c) => c.semesterId === activeSemesterId);
  const weeklyView = Boolean(semester) || noneMode;
  const weekStartDate = semester?.startDate ?? null;
  const semesterTasks = useMergedTasks(activeSemesterId)
  const classNameById = classes.reduce((acc, cls) => {
    acc[cls.id] = cls.name
    return acc
  }, {})
  const allHolidays = useStore((s) => s.holidays);
  const semesterHolidays = (allHolidays ?? []).filter(
    (h) => h.semesterId === activeSemesterId,
  );
  const lang = useStore((s) => s.lang ?? "en");
  const t = useStrings(lang);
  const [displayWeek, setDisplayWeek] = useState(null);
  const week = displayWeek ?? currentWeek ?? 1;
  const { overall, byClass, groups } = useTaskProgress(
    activeSemesterId,
    classes,
    week,
    semesterTasks,
    weekDateBounds ? weekDateBounds(week) : null,
    currentWeek,
  );

  const prevOverall = useRef(overall);
  const allDone = overall >= 1 && groups.some((g) => g.tasks.length > 0);

  useEffect(() => {
    if (
      overall >= 1 &&
      prevOverall.current < 1 &&
      groups.some((g) => g.tasks.length > 0)
    ) {
      fireConfetti();
    }
    prevOverall.current = overall;
  }, [overall, groups]);

  if (!weeklyView) {
    const otherGroup = groups.find(g => g.cls.id === 'other')
    return (
      <div className="relative flex flex-col h-tab-pane p-4 pt-8 gap-4 md:px-8">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <PageHeading title={t.tasks} />
          <HeaderBell />
        </div>
        <AddTaskButton semesterId={activeSemesterId} classes={[]} weekCount={1} currentWeek={1} startDate={null}
          className="absolute bottom-4 right-4 z-20 md:bottom-6 md:right-6" floating dockFor="tasks" />
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-20">
          {otherGroup && otherGroup.tasks.length > 0
            ? <ClassSection cls={otherGroup.cls} tasks={otherGroup.tasks} ratio={byClass[otherGroup.cls.id] ?? 0} />
            : <EmptyState icon={ListChecks} title={t.noTasks} />
          }
        </div>
      </div>
    )
  }

  const renderWeekSelector = (shownWeek) => (
    <WeekSelector
      week={shownWeek}
      weekCount={weekCount}
      startDate={weekStartDate}
      rangeFor={weekDateRange}
      semesterHolidays={semesterHolidays}
      onChange={(fn) => setDisplayWeek((w) => fn(w ?? week))}
    />
  );

  return (
    <div className="relative flex flex-col h-tab-pane select-none">
      <PageHeading title={t.tasks} className="pointer-events-none absolute top-10 left-8 z-10 hidden md:block" />
      <div className="shrink-0 px-4 pt-6 md:px-6 md:pt-0">
        <div className="mb-2 flex items-center justify-between gap-2 md:hidden">
          <PageHeading title={t.tasks} />
          <HeaderBell />
        </div>
        <div className="md:not-empty:pt-8">
          <TaskAlertsPanel tasks={semesterTasks} classNameById={classNameById} />
        </div>
      </div>

      <div className="flex-1 min-h-0 md:hidden flex flex-col">
        <SwipePager
          pageKey={`week:${week}`} pageGroup="week" pageOrder={week}
          canPrev={week > 1} canNext={week < weekCount}
          onPrev={() => setDisplayWeek(() => Math.max(1, week - 1))}
          onNext={() => setDisplayWeek(() => Math.min(weekCount, week + 1))}
          renderPage={step => (
            <MobileWeekPage
              week={Math.min(weekCount, Math.max(1, week + step))}
              currentWeek={currentWeek}
              activeSemesterId={activeSemesterId}
              classes={classes}
              semesterTasks={semesterTasks}
              weekDateBounds={weekDateBounds}
              renderWeekSelector={renderWeekSelector}
              t={t}
            />
          )}
        />
      </div>

      <DesktopLayout
        overall={overall}
        allDone={allDone}
        groups={groups}
        byClass={byClass}
        t={t}
        onPrevWeek={() => setDisplayWeek(() => Math.max(1, week - 1))}
        onNextWeek={() => setDisplayWeek(() => Math.min(weekCount, week + 1))}
        canPrevWeek={week > 1}
        canNextWeek={week < weekCount}
        weekSelector={renderWeekSelector(week)}
      />

      <AddTaskButton
        semesterId={activeSemesterId}
        classes={classes}
        weekCount={weekCount}
        currentWeek={week}
        startDate={weekStartDate}
        rangeFor={weekDateRange}
        dateToWeekFn={dateToWeek}
        className="absolute bottom-4 right-4 z-20 md:bottom-6 md:right-6"
        floating
        dockFor="tasks"
      />
    </div>
  );
}