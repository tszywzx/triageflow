import { useState, type DragEvent } from 'react'
import { Inbox } from 'lucide-react'
import {
  STATUS_CONFIG,
  median,
  type Patient,
  type PatientStatus,
} from '@/lib/triage'
import { cn } from '@/lib/utils'
import { PatientCard, type CardViewer } from './PatientCard'

export interface BoardPatient extends Patient {
  recordId: string
  createdBy?: string
}

interface BoardLaneProps {
  status: PatientStatus
  patients: BoardPatient[]
  now: number
  canMove: boolean
  pendingId: string | null
  assignedNames: Map<string, string>
  viewersByPatient: Map<string, CardViewer[]>
  onOpen: (patientId: string) => void
  onMove: (patientId: string, status: PatientStatus) => void
  onDragStart: (patientId: string) => void
  onDragEnd: () => void
}

export function BoardLane({
  status,
  patients,
  now,
  canMove,
  pendingId,
  assignedNames,
  viewersByPatient,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: BoardLaneProps) {
  const [dragOver, setDragOver] = useState(false)
  const config = STATUS_CONFIG[status]
  const laneMinutes = patients.map((patient) =>
    Math.max(
      0,
      Math.floor(
        (now - Date.parse(patient.lastMovedAt ?? patient.arrivedAt)) / 60_000,
      ),
    ),
  )
  const medianMinutes = median(laneMinutes)

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!canMove) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDragOver(true)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragOver(false)
    if (!canMove) return
    const patientId = event.dataTransfer.getData('text/plain')
    if (patientId) onMove(patientId, status)
  }

  return (
    <section
      data-testid={`lane-${status}`}
      aria-label={`${config.label} lane`}
      className={cn(
        'flex min-h-0 min-w-[200px] flex-col rounded-lg border border-border/70 bg-shell-panel/40 transition-colors',
        dragOver && 'border-primary/50 bg-primary/[0.03]',
      )}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2.5">
        <span
          aria-hidden
          className="size-1.5 rounded-full"
          style={{ backgroundColor: config.color }}
        />
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          {config.code}
        </span>
        <h2 className="text-[12px] font-medium text-foreground">{config.label}</h2>
        <span className={cn('font-mono text-[10px] tabular-nums', config.text)}>
          {String(patients.length).padStart(2, '0')}
        </span>
        <span className="ml-auto font-mono text-[9px] tabular-nums text-muted-foreground/70">
          {medianMinutes !== null ? `MED ${Math.round(medianMinutes)}m` : '—'}
        </span>
      </header>

      <div className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
        {patients.length === 0 ? (
          <div
            className={cn(
              'flex h-28 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border/70 text-center',
              dragOver && 'border-primary/40',
            )}
          >
            <Inbox className="size-4 text-muted-foreground/40" />
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60">
              {dragOver ? `Move to ${config.label}` : 'Lane clear'}
            </p>
          </div>
        ) : (
          patients.map((patient) => (
            <PatientCard
              key={patient.recordId}
              patient={patient}
              now={now}
              assignedName={patient.assignedTo ? assignedNames.get(patient.assignedTo) : null}
              viewers={viewersByPatient.get(patient.recordId) ?? []}
              canMove={canMove}
              pending={pendingId === patient.recordId}
              onOpen={() => onOpen(patient.recordId)}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            />
          ))
        )}
        {dragOver && patients.length > 0 && (
          <div className="rounded-md border border-dashed border-primary/40 bg-primary/[0.03] py-2 text-center font-mono text-[9px] uppercase tracking-[0.12em] text-primary">
            Drop to move to {config.label}
          </div>
        )}
      </div>
    </section>
  )
}
