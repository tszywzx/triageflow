import type { DragEvent, KeyboardEvent } from 'react'
import { Eye, GripVertical, Sparkles } from 'lucide-react'
import { ACUITY_CONFIG, isOverdue, type Patient } from '@/lib/triage'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui'

export interface CardViewer {
  name: string
  short: string
}

interface PatientCardProps {
  patient: Patient & { recordId: string }
  now: number
  assignedName?: string | null
  viewers: CardViewer[]
  canMove: boolean
  pending: boolean
  onOpen: () => void
  onDragStart: (patientId: string) => void
  onDragEnd: () => void
}

export function PatientCard({
  patient,
  now,
  assignedName,
  viewers,
  canMove,
  pending,
  onOpen,
  onDragStart,
  onDragEnd,
}: PatientCardProps) {
  const acuity = ACUITY_CONFIG[patient.acuity]
  const overdue = isOverdue(patient, now)
  const waitMinutes = Math.max(
    0,
    Math.floor(
      (now -
        Date.parse(
          patient.status === 'waiting'
            ? patient.arrivedAt
            : patient.lastMovedAt ?? patient.arrivedAt,
        )) /
        60_000,
    ),
  )
  const clockLabel =
    patient.status === 'waiting'
      ? 'WAIT'
      : patient.status === 'triaged'
        ? 'HOLD'
        : patient.status === 'in-room'
          ? 'IN'
          : 'OUT'

  function handleDragStart(event: DragEvent<HTMLElement>) {
    if (!canMove) {
      event.preventDefault()
      return
    }
    event.dataTransfer.setData('text/plain', patient.recordId)
    event.dataTransfer.effectAllowed = 'move'
    onDragStart(patient.recordId)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen()
    }
  }

  return (
    <article
      data-testid={`patient-card-${patient.recordId}`}
      role="button"
      tabIndex={0}
      aria-label={`${patient.name}, ${acuity.label}, ${patient.status}`}
      draggable={canMove}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      className={cn(
        'rise-in group relative cursor-pointer rounded-lg border border-border bg-card px-3 py-2.5 pl-3.5 text-left shadow-[0_1px_0_0_rgba(255,255,255,0.02)_inset] transition-[border-color,background-color,transform] hover:border-input hover:bg-[#141c19] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        canMove && 'active:cursor-grabbing',
        pending && 'pointer-events-none opacity-50',
      )}
    >
      <span
        aria-hidden
        className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full"
        style={{ backgroundColor: acuity.color }}
      />

      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className={cn('font-mono text-[9px] font-medium uppercase tracking-[0.12em]', acuity.text)}>
              {acuity.label}
            </span>
            {overdue && (
              <span className="rounded-sm border border-destructive/30 bg-destructive/10 px-1 py-px font-mono text-[8px] uppercase tracking-[0.08em] text-destructive">
                Overdue
              </span>
            )}
            <span className="ml-auto font-mono text-[9px] tabular-nums text-muted-foreground">
              {clockLabel} {waitMinutes}m
            </span>
          </div>

          <h3 className="mt-1 truncate text-[13px] font-medium leading-tight text-foreground">
            {patient.name}
          </h3>
          <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
            {patient.age}
            {patient.sex}
            {patient.room ? ` · ${patient.room}` : ' · Waiting room'}
            {patient.mrn ? ` · ${patient.mrn}` : ''}
          </p>

          <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {patient.chiefComplaint}
          </p>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5 border-t border-border/60 pt-1.5">
        {assignedName ? (
          <>
            <Avatar className="size-4">
              <AvatarFallback className="bg-secondary text-[7px] text-secondary-foreground">
                {assignedName
                  .split(/\s+/)
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="max-w-[92px] truncate text-[10px] text-muted-foreground">
              {assignedName}
            </span>
          </>
        ) : (
          <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/60">
            Unassigned
          </span>
        )}

        {patient.aiSummary && (
          <span
            className="inline-flex items-center gap-1 rounded-sm border border-primary/20 bg-primary/10 px-1 py-px font-mono text-[8px] uppercase tracking-[0.08em] text-primary"
            aria-label="AI handoff brief ready"
          >
            <Sparkles className="size-2.5" />
            Brief
          </span>
        )}

        {viewers.length > 0 && (
          <span
            className="ml-auto inline-flex items-center gap-1 font-mono text-[9px] text-info"
            aria-label={`${viewers.map((viewer) => viewer.name).join(', ')} viewing`}
          >
            <Eye className="size-3" />
            {viewers.length}
          </span>
        )}

        {canMove && (
          <GripVertical
            aria-hidden
            className={cn(
              'size-3.5 shrink-0 cursor-grab text-muted-foreground/30 transition-opacity',
              viewers.length > 0 ? 'ml-1' : 'ml-auto',
            )}
          />
        )}
      </div>
    </article>
  )
}
