import { Clock3, DoorOpen, TimerReset, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatDuration } from '@/lib/triage'
import { cn } from '@/lib/utils'

export interface BoardMetrics {
  waiting: number
  medianWaitMs: number | null
  longestWaitMs: number | null
  longestWaitName: string | null
  inRoom: number
  doorToDoctorMs: number | null
}

export function BoardStats({ metrics }: { metrics: BoardMetrics }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
      <Metric
        icon={<Users className="size-3.5" />}
        label="Waiting"
        value={String(metrics.waiting).padStart(2, '0')}
        hint={
          metrics.medianWaitMs != null
            ? `median ${formatDuration(metrics.medianWaitMs)}`
            : 'queue clear'
        }
      />
      <Metric
        icon={<TimerReset className="size-3.5" />}
        label="Longest wait"
        value={metrics.longestWaitMs != null ? formatDuration(metrics.longestWaitMs) : '—'}
        hint={metrics.longestWaitName ?? 'no one waiting'}
        tone={metrics.longestWaitMs != null && metrics.longestWaitMs > 45 * 60_000 ? 'warn' : 'default'}
      />
      <Metric
        icon={<DoorOpen className="size-3.5" />}
        label="In room"
        value={String(metrics.inRoom).padStart(2, '0')}
        hint="of 12 monitored bays"
      />
      <Metric
        icon={<Clock3 className="size-3.5" />}
        label="Door → MD"
        value={metrics.doorToDoctorMs != null ? formatDuration(metrics.doorToDoctorMs) : '—'}
        hint="today's average"
      />
    </div>
  )
}

function Metric({
  icon,
  label,
  value,
  hint,
  tone = 'default',
}: {
  icon: ReactNode
  label: string
  value: string
  hint: string
  tone?: 'default' | 'warn'
}) {
  return (
    <div className="bg-shell-panel/60 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="font-mono text-[9px] uppercase tracking-[0.16em]">{label}</span>
      </div>
      <p
        className={cn(
          'mt-1 font-mono text-[21px] font-medium leading-none tabular-nums tracking-tight',
          tone === 'warn' ? 'text-warning' : 'text-foreground',
        )}
      >
        {value}
      </p>
      <p className="mt-1 truncate font-mono text-[9px] text-muted-foreground/70">{hint}</p>
    </div>
  )
}
