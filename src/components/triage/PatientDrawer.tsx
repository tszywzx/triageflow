import { useEffect, useState, type ReactNode } from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import {
  ArrowRight,
  BedDouble,
  Check,
  ChevronRight,
  Clock3,
  FileText,
  Lock,
  Sparkles,
  Stethoscope,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useQuery } from 'deepspace'
import type { RoomUser } from 'deepspace'
import {
  ACUITY_CONFIG,
  STATUS_CONFIG,
  PATIENT_STATUSES,
  formatTimeOfDay,
  relativeTime,
  type ActivityEntry,
  type PatientStatus,
  type Vitals,
} from '@/lib/triage'
import { callAction, actionErrorMessage } from '@/lib/actions-client'
import { cn } from '@/lib/utils'
import {
  Avatar,
  AvatarFallback,
  Button,
  ConfirmModal,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useToast,
} from '@/components/ui'
import type { BoardPatient } from './BoardLane'
import type { CardViewer } from './PatientCard'

interface PatientDrawerProps {
  patient: BoardPatient
  assignedName: string | null
  viewers: CardViewer[]
  physicians: RoomUser[]
  canDisposition: boolean
  canEdit: boolean
  now: number
  onClose: () => void
  onEdit: () => void
  onDeleted: () => void
}

const UNASSIGNED = '__unassigned__'

export function PatientDrawer({
  patient,
  assignedName,
  viewers,
  physicians,
  canDisposition,
  canEdit,
  now,
  onClose,
  onEdit,
  onDeleted,
}: PatientDrawerProps) {
  const { success, error } = useToast()
  const [pendingStatus, setPendingStatus] = useState<PatientStatus | null>(null)
  const [savingAssignment, setSavingAssignment] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [assignedTo, setAssignedTo] = useState(patient.assignedTo ?? UNASSIGNED)
  const [room, setRoom] = useState(patient.room ?? '')

  const { records: activityRecords } = useQuery<ActivityEntry>('activity', {
    where: { patientId: patient.recordId },
    orderBy: 'at',
    orderDir: 'desc',
    limit: 12,
  })

  useEffect(() => {
    setAssignedTo(patient.assignedTo ?? UNASSIGNED)
    setRoom(patient.room ?? '')
  }, [patient.assignedTo, patient.room])

  const acuity = ACUITY_CONFIG[patient.acuity]
  const status = STATUS_CONFIG[patient.status]
  const currentIndex = PATIENT_STATUSES.indexOf(patient.status)
  const nextStatus: PatientStatus | null =
    currentIndex >= 0 && currentIndex < PATIENT_STATUSES.length - 1
      ? PATIENT_STATUSES[currentIndex + 1]
      : null
  const assignmentDirty =
    (patient.assignedTo ?? UNASSIGNED) !== assignedTo || (patient.room ?? '') !== room

  async function moveTo(target: PatientStatus) {
    if (!canDisposition || target === patient.status) return
    setPendingStatus(target)
    try {
      await callAction('updatePatient', { patientId: patient.recordId, status: target })
      success(
        target === 'discharged' ? 'Patient discharged' : `Moved to ${STATUS_CONFIG[target].label}`,
        `${patient.name} is now ${STATUS_CONFIG[target].label.toLowerCase()}.`,
      )
    } catch (cause) {
      error('Could not move patient', actionErrorMessage(cause))
    } finally {
      setPendingStatus(null)
    }
  }

  async function saveAssignment() {
    if (!canDisposition || !assignmentDirty) return
    setSavingAssignment(true)
    try {
      await callAction('updatePatient', {
        patientId: patient.recordId,
        room,
        assignedTo: assignedTo === UNASSIGNED ? null : assignedTo,
      })
      success('Assignment saved', 'The board is updated for everyone.')
    } catch (cause) {
      error('Could not save assignment', actionErrorMessage(cause))
    } finally {
      setSavingAssignment(false)
    }
  }

  async function generateSummary() {
    if (summarizing) return
    setSummarizing(true)
    try {
      await callAction('summarizePatient', { patientId: patient.recordId })
      success('Handoff brief ready', 'The brief is now attached to this patient.')
    } catch (cause) {
      error('Brief could not be generated', actionErrorMessage(cause))
    } finally {
      setSummarizing(false)
    }
  }

  async function removePatient() {
    setDeleting(true)
    try {
      await callAction('deletePatient', { patientId: patient.recordId })
      success('Patient removed', `${patient.name} was removed from the board.`)
      setConfirmDelete(false)
      onDeleted()
    } catch (cause) {
      error('Could not remove patient', actionErrorMessage(cause))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0" />
        <DialogPrimitive.Popup className="drawer-in fixed right-0 top-0 z-50 flex h-dvh w-full max-w-[560px] flex-col border-l border-border bg-background shadow-[0_0_80px_-20px_rgba(0,0,0,0.8)] outline-none">
          <div className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.1em]',
                    acuity.border,
                    acuity.bg,
                    acuity.text,
                  )}
                >
                  {acuity.label} · {acuity.name}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em]',
                    status.border,
                    status.bg,
                    status.text,
                  )}
                >
                  <span className={cn('size-1 rounded-full', status.dot)} />
                  {status.label}
                </span>
                {viewers.length > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] text-info">
                    <span className="size-1.5 rounded-full bg-info live-dot" />
                    {viewers.map((viewer) => viewer.name.split(' ')[0]).join(', ')} viewing
                  </span>
                )}
              </div>
              <DialogPrimitive.Title className="mt-2 truncate text-[22px] font-semibold tracking-[-0.02em] text-foreground">
                {patient.name}
              </DialogPrimitive.Title>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                {patient.age}
                {patient.sex}
                {patient.mrn ? ` · ${patient.mrn}` : ''} · Arrived {formatTimeOfDay(patient.arrivedAt)}
              </p>
            </div>
            <DialogPrimitive.Close
              aria-label="Close patient"
              className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <section className="border-b border-border px-5 py-4">
              <SectionLabel icon={<FileText className="size-3.5" />} label="Presentation" />
              <p className="mt-2 text-[13px] leading-relaxed text-foreground">
                {patient.chiefComplaint}
              </p>
              {patient.notes && (
                <p className="mt-2 rounded-md border border-border bg-card/50 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
                  {patient.notes}
                </p>
              )}
            </section>

            <section className="border-b border-border px-5 py-4">
              <SectionLabel icon={<Stethoscope className="size-3.5" />} label="Vitals" />
              <div className="mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border">
                <Vital label="HR" value={patient.vitals?.hr} unit="bpm" tone={heartTone(patient.vitals)} />
                <Vital
                  label="BP"
                  value={
                    patient.vitals?.sbp != null && patient.vitals?.dbp != null
                      ? `${patient.vitals.sbp}/${patient.vitals.dbp}`
                      : null
                  }
                  unit="mmHg"
                  tone={pressureTone(patient.vitals)}
                />
                <Vital label="RR" value={patient.vitals?.rr} unit="/min" />
                <Vital
                  label="SpO₂"
                  value={patient.vitals?.spo2}
                  unit="%"
                  tone={(patient.vitals?.spo2 ?? 100) < 92 ? 'critical' : 'normal'}
                />
                <Vital label="Temp" value={patient.vitals?.temp} unit="°C" />
                <Vital
                  label="Door → MD"
                  value={doorToDoctor(patient)}
                  unit="min"
                  tone="normal"
                />
              </div>
            </section>

            <section className="border-b border-border px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <SectionLabel icon={<ArrowRight className="size-3.5" />} label="Disposition" />
                {!canDisposition && (
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                    <Lock className="size-3" />
                    Physician only
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-1">
                {PATIENT_STATUSES.map((value, index) => {
                  const config = STATUS_CONFIG[value]
                  const reached = index <= currentIndex
                  const current = value === patient.status
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={!canDisposition || pendingStatus !== null}
                      onClick={() => moveTo(value)}
                      className={cn(
                        'relative flex flex-col items-start gap-1 rounded-md border px-2 py-2 text-left transition-colors',
                        current
                          ? cn(config.border, config.bg)
                          : reached
                            ? 'border-border bg-card/40'
                            : 'border-border/60 bg-transparent',
                        canDisposition ? 'hover:border-input hover:bg-card' : 'cursor-default',
                      )}
                    >
                      <span
                        className={cn(
                          'font-mono text-[8px] uppercase tracking-[0.1em]',
                          current ? config.text : 'text-muted-foreground/60',
                        )}
                      >
                        {config.code}
                      </span>
                      <span
                        className={cn(
                          'text-[10px] leading-tight',
                          current ? 'font-medium text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {config.label}
                      </span>
                      {current && (
                        <span className={cn('mt-auto h-0.5 w-full rounded-full', config.dot)} />
                      )}
                    </button>
                  )
                })}
              </div>

              {canDisposition && (
                <div className="mt-2.5 flex items-center gap-2">
                  {nextStatus ? (
                    <Button
                      variant={nextStatus === 'discharged' ? 'secondary' : 'default'}
                      className="h-9 flex-1"
                      loading={pendingStatus === nextStatus}
                      disabled={pendingStatus !== null}
                      onClick={() => moveTo(nextStatus)}
                    >
                      {nextStatus === 'discharged' ? (
                        <>
                          Discharge patient <Check className="size-4" />
                        </>
                      ) : (
                        <>
                          Move to {STATUS_CONFIG[nextStatus].label} <ChevronRight className="size-4" />
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      className="h-9 flex-1"
                      loading={pendingStatus === 'triaged'}
                      disabled={pendingStatus !== null}
                      onClick={() => moveTo('triaged')}
                    >
                      Reopen as triaged
                    </Button>
                  )}
                </div>
              )}
            </section>

            <section className="border-b border-border px-5 py-4">
              <SectionLabel icon={<BedDouble className="size-3.5" />} label="Assignment" />
              <div className="mt-2.5 grid gap-2 sm:grid-cols-[1fr_1fr]">
                <div className="space-y-1.5">
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                    Room
                  </p>
                  {canDisposition ? (
                    <Input
                      value={room}
                      onChange={(event) => setRoom(event.target.value)}
                      placeholder="Bay 4"
                      maxLength={32}
                      className="h-9"
                    />
                  ) : (
                    <p className="flex h-9 items-center rounded-md border border-border bg-card/40 px-3 text-[12px] text-foreground">
                      {patient.room || 'Not assigned'}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                    Physician
                  </p>
                  {canDisposition ? (
                    <Select value={assignedTo} onValueChange={setAssignedTo}>
                      <SelectTrigger className="h-9" aria-label="Assigned physician">
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                        {physicians.map((physician) => (
                          <SelectItem key={physician.id} value={physician.id}>
                            {physician.name || physician.email || 'Physician'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="flex h-9 items-center gap-2 rounded-md border border-border bg-card/40 px-3 text-[12px] text-foreground">
                      <UserRound className="size-3.5 text-muted-foreground" />
                      {assignedName || 'Unassigned'}
                    </p>
                  )}
                </div>
              </div>
              {canDisposition && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2 h-8"
                  disabled={!assignmentDirty}
                  loading={savingAssignment}
                  onClick={saveAssignment}
                >
                  Save assignment
                </Button>
              )}
            </section>

            <section className="border-b border-border px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <SectionLabel icon={<Sparkles className="size-3.5" />} label="AI handoff brief" />
                <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/60">
                  Draft · verify
                </span>
              </div>

              {summarizing ? (
                <div className="mt-2.5 space-y-2 rounded-md border border-primary/20 bg-primary/[0.04] p-3">
                  {[0, 1, 2].map((line) => (
                    <div
                      key={line}
                      className="h-3 animate-pulse rounded-sm bg-primary/10"
                      style={{ width: `${88 - line * 14}%` }}
                    />
                  ))}
                  <p className="pt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-primary/70">
                    Reading chart…
                  </p>
                </div>
              ) : patient.aiSummary ? (
                <div className="mt-2.5 rounded-md border border-primary/20 bg-primary/[0.04] p-3">
                  <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-foreground">
                    {patient.aiSummary}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-primary/15 pt-2">
                    <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
                      {patient.aiSummaryBy ? `By ${patient.aiSummaryBy}` : 'Generated'}
                      {patient.aiSummaryAt ? ` · ${formatTimeOfDay(patient.aiSummaryAt)}` : ''}
                    </p>
                    <button
                      type="button"
                      disabled={summarizing}
                      onClick={generateSummary}
                      className="ml-auto font-mono text-[9px] uppercase tracking-[0.1em] text-primary hover:underline disabled:opacity-50"
                    >
                      Regenerate
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 rounded-md border border-dashed border-border bg-card/30 p-3">
                  <p className="text-[12px] leading-relaxed text-muted-foreground">
                    Turn the chief complaint, vitals and working note into a three-line handoff
                    brief for the next clinician.
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-2 h-8"
                    onClick={generateSummary}
                    disabled={summarizing}
                  >
                    <Sparkles className="size-3.5 text-primary" />
                    Generate handoff brief
                  </Button>
                </div>
              )}
            </section>

            <section className="px-5 py-4">
              <SectionLabel icon={<Clock3 className="size-3.5" />} label="Timeline" />
              <ol className="mt-2.5 space-y-3">
                {activityRecords.length === 0 && (
                  <li className="font-mono text-[10px] text-muted-foreground">No activity yet.</li>
                )}
                {activityRecords.map((entry) => (
                  <li key={entry.recordId} className="flex gap-2.5">
                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-border" />
                    <div className="min-w-0">
                      <p className="text-[11px] leading-snug text-foreground">
                        <span className="font-medium">{entry.data.actorName}</span>{' '}
                        <span className="text-muted-foreground">
                          {entry.data.summary.charAt(0).toLowerCase() + entry.data.summary.slice(1)}
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/60">
                        {relativeTime(entry.data.at, now)} · {formatTimeOfDay(entry.data.at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <footer className="flex items-center gap-2 border-t border-border px-5 py-3">
            <Button variant="secondary" size="sm" className="h-8" onClick={onEdit} disabled={!canEdit}>
              Edit intake
            </Button>
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/60">
              {canEdit ? 'Recorded in audit trail' : 'Only the registrar or a physician can edit'}
            </span>
            {canDisposition && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" />
                Remove
              </Button>
            )}
          </footer>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={removePatient}
        title={`Remove ${patient.name} from the board?`}
        description="This deletes the patient record. The audit entry stays in the activity log."
        confirmText="Remove patient"
        loading={deleting}
      />
    </DialogPrimitive.Root>
  )
}

function SectionLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-muted-foreground">{icon}</span>
      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
    </div>
  )
}

type VitalTone = 'normal' | 'warning' | 'critical'

function Vital({
  label,
  value,
  unit,
  tone = 'normal',
}: {
  label: string
  value: number | string | null | undefined
  unit: string
  tone?: VitalTone
}) {
  return (
    <div className="bg-card px-2.5 py-2">
      <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-0.5 font-mono text-[15px] font-medium tabular-nums leading-tight',
          tone === 'critical'
            ? 'text-destructive'
            : tone === 'warning'
              ? 'text-warning'
              : 'text-foreground',
        )}
      >
        {value ?? '—'}
        <span className="ml-1 text-[8px] font-normal text-muted-foreground">{value == null ? '' : unit}</span>
      </p>
    </div>
  )
}

function heartTone(vitals: Vitals | undefined): VitalTone {
  if (!vitals?.hr) return 'normal'
  if (vitals.hr > 130 || vitals.hr < 45) return 'critical'
  if (vitals.hr > 110) return 'warning'
  return 'normal'
}

function pressureTone(vitals: Vitals | undefined): VitalTone {
  if (vitals?.sbp == null) return 'normal'
  if (vitals.sbp >= 180 || vitals.sbp < 90) return 'critical'
  if (vitals.sbp >= 160) return 'warning'
  return 'normal'
}

function doorToDoctor(patient: BoardPatient): number | null {
  if (!patient.firstSeenAt) return null
  const minutes = Math.round(
    (Date.parse(patient.firstSeenAt) - Date.parse(patient.arrivedAt)) / 60_000,
  )
  return Number.isFinite(minutes) ? Math.max(0, minutes) : null
}
