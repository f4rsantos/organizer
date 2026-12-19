import { useStore } from "@/store/useStore";
import { useStrings } from "@/lib/strings";
import { GradeInput } from "./GradeInput";

export function PreviousSemestersSection({ semId }) {
  const semesters = useStore((s) => s.semesters);
  const grades = useStore((s) => s.grades);
  const setSemesterFinalGrade = useStore((s) => s.setSemesterFinalGrade);
  const lang = useStore((s) => s.lang ?? "en");
  const t = useStrings(lang);

  const pastSemesters = semesters.filter((s) => s.id !== semId);

  if (pastSemesters.length === 0) return null

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between px-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t.previousSemesters}</h2>
        <span className="text-xs text-muted-foreground">{t.finalGrade}</span>
      </div>
      <div className="divide-y divide-border/60 overflow-hidden rounded-3xl bg-card px-5">
        {pastSemesters.map((sem) => (
          <div key={sem.id} className="flex items-center justify-between py-2.5">
            <p className="text-sm font-medium">{sem.name}</p>
            <GradeInput
              value={grades[sem.id]?._semesterFinalGrade ?? null}
              aria-label={`${t.finalGrade} ${sem.name}`}
              onChange={(v) => setSemesterFinalGrade(sem.id, v)}
              className="h-10 w-16 text-center tabular-nums"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
