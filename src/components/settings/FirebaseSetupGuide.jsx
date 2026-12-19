import { useState } from 'react'
import { Check, ExternalLink } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { RulesBox } from '@/components/settings/RulesBox'
import { FirebaseConfigInput } from '@/components/settings/FirebaseConfigInput'
import { instructionSteps } from '@/lib/instructionSteps'
import { cn } from '@/lib/utils'

const PROJECT_STEP = 'firebaseStep1'
const RULES_STEP = 'firebaseStep2'
const STEPS = [PROJECT_STEP, RULES_STEP, 'firebaseStepAuth', 'firebaseStep3', 'firebaseStep4']
const LAST_STEP_INDEX = STEPS.length - 1
const CONSOLE_HOST = 'console.firebase.google.com'

function markerTone(active, done) {
  if (active) return 'bg-primary text-primary-foreground'
  return done ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground'
}

function StepMarker({ number, active, done }) {
  return (
    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums transition-colors duration-(--dur-snappy)', markerTone(active, done))}>
      {done && !active ? <Check className="h-3.5 w-3.5" /> : number}
    </span>
  )
}

function StepInstructions({ text }) {
  const { steps, notes } = instructionSteps(text)
  return (
    <div className="grid gap-3 text-sm leading-relaxed">
      {steps.length > 0 && (
        <ol className="grid gap-1.5 border-l-2 border-border pl-4">
          {steps.map((step, index) => <li key={index}>{step}</li>)}
        </ol>
      )}
      {notes.length > 0 && <p className="text-muted-foreground">{notes.join(' ')}</p>}
    </div>
  )
}

function ConsoleLink() {
  return (
    <a href={`https://${CONSOLE_HOST}`} target="_blank" rel="noreferrer"
      className={cn(buttonVariants({ variant: 'outline' }), 'justify-self-start')}>
      {CONSOLE_HOST} <ExternalLink />
    </a>
  )
}

function SetupStep({ id, index, t, active, done, connection, onOpen, onNext }) {
  return (
    <li>
      <button type="button" onClick={onOpen} aria-expanded={active}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
        <StepMarker number={index + 1} active={active} done={done} />
        <span className={cn('text-sm font-medium', !active && 'text-muted-foreground')}>{t[`${id}Title`]}</span>
      </button>
      {active && (
        <div className="grid min-w-0 gap-4 pr-4 pb-5 pl-14 animate-in fade-in duration-(--dur-spring)">
          <StepInstructions text={t[`${id}Desc`]} />
          {id === PROJECT_STEP && <ConsoleLink />}
          {id === RULES_STEP && <RulesBox label={t.firebaseRulesTemplateLink} />}
          {index === LAST_STEP_INDEX
            ? <FirebaseConfigInput t={t} connection={connection} />
            : <Button className="justify-self-start" onClick={onNext}>{t.firebaseNext}</Button>}
        </div>
      )}
    </li>
  )
}

export function FirebaseSetupGuide({ t, connection }) {
  const [step, setStep] = useState(0)
  return (
    <ol className="divide-y divide-border overflow-hidden rounded-3xl bg-card">
      {STEPS.map((id, index) => (
        <SetupStep key={id} id={id} index={index} t={t} connection={connection}
          active={index === step} done={index < step}
          onOpen={() => setStep(index)} onNext={() => setStep(index + 1)} />
      ))}
    </ol>
  )
}
