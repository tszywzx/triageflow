import { ArrowUpRight, CheckCircle2, TimerReset } from 'lucide-react'
import { ACUITY_CONFIG } from '@/lib/triage'
import type { BoardPatient } from './BoardLane'

interface NextUpBannerProps {
  patient: BoardPatient | null
  now: number
  onOpen: (patientId: string) => void
}

export function NextUpBanner({ patient, now, onOpen }: NextUpBannerProps) {
  if (!patient) {
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-border bg-shell-panel/40 px-3 py-2.5">
        <CheckCircle2 className="size-4 text-success" />
        <p className="text-[12px] text-muted-foreground">
          <span className="font-medium text-foreground">Board is clear.</span> No one is waiting
          for a clinician right now.
        </p>
      </div>
    )
  }

  const acuity = ACUITY_CONFIG[patient.acuity]
  const waitMinutes = Math.max(0, Math.floor((now - Date.parse(patient.arrivedAt)) / 60_000))

  return (
    <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden rounded-lg border border-primary/25 bg-primary/[0.045] px-3 py-2.5">
      <span className="absolute inset-y-0 left-0 w-0.5 bg-primary" />
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-primary">
          <TimerReset className="size-3" />
          Next up
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-foreground">
            {patient.name}
            <span className={`ml-2 font-mono text-[9px] uppercase tracking-[0.1em] ${acuity.text}`}>
              {acuity.label}
            </span>
          </p>
          <p className="truncate text-[10px] text-muted-foreground">{patient.chiefComplaint}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] tabular-nums text-warning">
          {waitMinutes}m wait
        </span>
        <button
          type="button"
          onClick={() => onOpen(patient.recordId)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 font-mono text-[9px] uppercase tracking-[0.1em] text-primary transition-colors hover:bg-primary/20"
        >
          Open
          <ArrowUpRight className="size-3" />
        </button>
      </div>
    </div>
  )
}
