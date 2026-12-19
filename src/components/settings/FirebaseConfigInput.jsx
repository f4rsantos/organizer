import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function FirebaseConfigInput({ t, connection, className }) {
  const { raw, setRaw, error, testing, submit } = connection
  return (
    <div className={cn('grid gap-3', className)}>
      <textarea
        className="w-full resize-none rounded-2xl border border-line-strong bg-background px-4 py-3 font-mono text-xs leading-relaxed text-foreground transition placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:outline-none"
        rows={6}
        aria-label={t.firebaseStep4Title}
        placeholder={t.firebaseConfigPlaceholder}
        value={raw}
        onChange={e => setRaw(e.target.value)}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" onClick={submit} disabled={!raw.trim() || testing}>
        {testing && <Loader2 className="animate-spin" />}
        {testing ? t.firebaseSyncing : t.firebaseSave}
      </Button>
    </div>
  )
}
