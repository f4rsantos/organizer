import { AlertTriangle } from 'lucide-react'

export function ToolSupportWarningBanner({ t }) {
  return (
    <div className="flex items-start gap-2 rounded-2xl bg-danger-soft p-3 text-destructive">
      <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
      <p className="text-xs text-destructive leading-relaxed">{t.aiToolSupportRedirect}</p>
    </div>
  )
}
