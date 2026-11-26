/* home pattern: data-forward — the live ED board, lane counts and wait clocks above the fold */

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DoorOpen, Filter, Plus, Radio, RefreshCw, ShieldAlert } from 'lucide-react'
import { useAuth, usePresenceRoom, useQuery, useUsers } from 'deepspace'
import type { RoomUser } from 'deepspace'
import {
  PATIENT_STATUSES,
  STATUS_CONFIG,
  clinicalRole,
  initials,
  isSameLocalDay,
  median,
  sortForBoard,
  type ActivityEntry,
  type Patient,
  type PatientIntakeInput,
  type PatientStatus,
} from '@/lib/triage'
import { callAction, actionErrorMessage } from '@/lib/actions-client'
import { cn } from '@/lib/utils'
import { useNow } from '@/lib/use-now'
import { Button, SearchInput, useToast } from '@/components/ui'
import { BoardLane, type BoardPatient } from '@/components/triage/BoardLane'
import { BoardRail } from '@/components/triage/BoardRail'
import { BoardStats, type BoardMetrics } from '@/components/triage/BoardStats'
import { IntakeDialog } from '@/components/triage/IntakeDialog'
import { NextUpBanner } from '@/components/triage/NextUpBanner'
import { PatientDrawer } from '@/components/triage/PatientDrawer'
import type { CardViewer } from '@/components/triage/PatientCard'

export default function BoardPage() {
  const { success, error } = useToast()
  const now = useNow(15_000)
  const { userId } = useAuth()
  const { users, usersLoaded } = useUsers()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null)
  const [intakeOpen, setIntakeOpen] = useState(false)
  const [editing, setEditing] = useState<BoardPatient | null>(null)
  const [movingId, setMovingId] = useState<string | null>(null)
  const [seeding, setSeeding] = useState(false)

  const { records, status, error: queryError } = useQuery<Patient>('patients', {
    orderBy: 'arrivedAt',
    orderDir: 'asc',
  })
  const { records: activityRecords } = useQuery<ActivityEntry>('activity', {
    orderBy: 'at',
    orderDir: 'desc',
    limit: 50,
  })

  const { peers, updateState } = usePresenceRoom('triage:board')

  const me = useMemo(() => users.find((user) => user.id === userId), [users, userId])
  const role = clinicalRole(me?.role)
  const canDisposition = role.canDisposition
  const canRegister = role.canRegister

  const patients = useMemo<BoardPatient[]>(
    () =>
      records.map((record) => ({
        ...record.data,
        recordId: record.recordId,
        createdBy: record.createdBy,
      })),
    [records],
  )

  const assignedNames = useMemo(() => {
    const map = new Map<string, string>()
    for (const user of users) map.set(user.id, user.name || user.email || 'Clinician')
    return map
  }, [users])

  const physicians = useMemo(
    () => users.filter((user) => user.role === 'admin') as RoomUser[],
    [users],
  )

  const selected = selectedId ? patients.find((patient) => patient.recordId === selectedId) ?? null : null

  const viewersByPatient = useMemo(() => {
    const map = new Map<string, CardViewer[]>()
    for (const peer of peers) {
      const patientId = typeof peer.state.patientId === 'string' ? peer.state.patientId : null
      if (!patientId) continue
      const list = map.get(patientId) ?? []
      list.push({ name: peer.userName, short: initials(peer.userName) })
      map.set(patientId, list)
    }
    return map
  }, [peers])

  // Open the intake dialog from the rail shortcut (?new=1) and clean the URL.
  useEffect(() => {
    if (searchParams.get('new') !== '1' || !usersLoaded) return
    if (canRegister) {
      setEditing(null)
      setIntakeOpen(true)
    }
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams, canRegister, usersLoaded])

  // Broadcast which patient this tab is reviewing; the card shows a peer eye.
  useEffect(() => {
    updateState({ patientId: selectedId, since: Date.now() })
  }, [selectedId, updateState])
  useEffect(() => {
    return () => {
      updateState({ patientId: null })
    }
  }, [updateState])

  // Open a just-created patient once its broadcast lands in the query store.
  useEffect(() => {
    if (!pendingOpenId) return
    if (patients.some((patient) => patient.recordId === pendingOpenId)) {
      setSelectedId(pendingOpenId)
      setPendingOpenId(null)
    }
  }, [patients, pendingOpenId])

  // Keyboard: N opens registration when no overlay is up.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return
      if (event.key.toLowerCase() === 'n' && canRegister && !intakeOpen && !selectedId) {
        event.preventDefault()
        setEditing(null)
        setIntakeOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canRegister, intakeOpen, selectedId])

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return patients
    return patients.filter((patient) =>
      [patient.name, patient.chiefComplaint, patient.room, patient.mrn]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [patients, search])

  const lanes = useMemo(() => {
    const waiting = filteredPatients
      .filter((patient) => patient.status === 'waiting')
      .sort(sortForBoard)
    const triaged = filteredPatients
      .filter((patient) => patient.status === 'triaged')
      .sort(sortForBoard)
    const inRoom = filteredPatients
      .filter((patient) => patient.status === 'in-room')
      .sort(
        (a, b) =>
          Date.parse(a.lastMovedAt ?? a.arrivedAt) - Date.parse(b.lastMovedAt ?? b.arrivedAt),
      )
    const discharged = filteredPatients
      .filter(
        (patient) =>
          patient.status === 'discharged' && isSameLocalDay(patient.dischargedAt, now),
      )
      .sort(
        (a, b) => Date.parse(b.dischargedAt ?? '') - Date.parse(a.dischargedAt ?? ''),
      )
    return { waiting, triaged, 'in-room': inRoom, discharged } as Record<PatientStatus, BoardPatient[]>
  }, [filteredPatients, now])

  const metrics = useMemo<BoardMetrics>(() => {
    const waiting = patients.filter((patient) => patient.status === 'waiting')
    const waits = waiting
      .map((patient) => Math.max(0, now - Date.parse(patient.arrivedAt)))
      .filter(Number.isFinite)
    const longestIndex = waits.reduce(
      (best, value, index) => (value > (waits[best] ?? -1) ? index : best),
      -1,
    )
    const seenToday = patients.filter(
      (patient) => patient.firstSeenAt && isSameLocalDay(patient.firstSeenAt, now),
    )
    const doorToDoctor = seenToday.map(
      (patient) => Date.parse(patient.firstSeenAt as string) - Date.parse(patient.arrivedAt),
    )
    return {
      waiting: waiting.length,
      medianWaitMs: median(waits),
      longestWaitMs: waits[longestIndex] ?? null,
      longestWaitName: longestIndex >= 0 ? waiting[longestIndex]?.name ?? null : null,
      inRoom: patients.filter((patient) => patient.status === 'in-room').length,
      doorToDoctorMs:
        doorToDoctor.length > 0
          ? doorToDoctor.reduce((sum, value) => sum + value, 0) / doorToDoctor.length
          : null,
    }
  }, [patients, now])

  const nextPatient = useMemo(
    () =>
      patients
        .filter((patient) => patient.status === 'waiting' || patient.status === 'triaged')
        .sort(sortForBoard)[0] ?? null,
    [patients],
  )

  const selectedCanEdit =
    !!selected &&
    (canDisposition || (role.canRegister && selected.createdBy === userId))

  async function movePatient(patientId: string, target: PatientStatus) {
    if (!canDisposition) {
      error('Physician role required', 'Nurses can register and prepare patients, but only a physician moves the board.')
      return
    }
    const patient = patients.find((row) => row.recordId === patientId)
    if (!patient || patient.status === target) return
    setMovingId(patientId)
    try {
      await callAction('updatePatient', { patientId, status: target })
      success(
        target === 'discharged' ? 'Discharged' : `Moved to ${STATUS_CONFIG[target].label}`,
        `${patient.name} is now ${STATUS_CONFIG[target].label.toLowerCase()}.`,
      )
    } catch (cause) {
      error('Could not move patient', actionErrorMessage(cause))
    } finally {
      setMovingId(null)
    }
  }

  async function submitIntake(input: PatientIntakeInput) {
    const payload = { ...input } as Record<string, unknown>
    if (editing) {
      await callAction('updatePatientIntake', { ...payload, patientId: editing.recordId })
      success('Intake updated', `${editing.name}'s chart is synced.`)
      setIntakeOpen(false)
      setEditing(null)
      return
    }
    const result = await callAction<{ recordId: string }>('createPatient', payload)
    success('Patient registered', 'The board is updated for every connected screen.')
    setPendingOpenId(result.recordId)
    setIntakeOpen(false)
  }

  async function loadDemoBoard() {
    setSeeding(true)
    try {
      const result = await callAction<{ created: number }>('seedDemoBoard', {})
      success('Demo board loaded', `${result.created} patients are now live for the team.`)
    } catch (cause) {
      error('Could not load the demo board', actionErrorMessage(cause))
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-border px-4 pb-3 pt-4 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success live-dot" />
              Live triage · ED North
              {peers.length > 0 && (
                <span className="text-muted-foreground/60">· {peers.length + 1} reviewing</span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-foreground">
                Triage board
              </h1>
              <span className="rounded-full border border-border bg-card/50 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-muted-foreground">
                {usersLoaded ? `${role.label} · ${role.short}` : 'Resolving role…'}
              </span>
              {!canDisposition && usersLoaded && (
                <span className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/70">
                  <ShieldAlert className="size-3" />
                  View &amp; intake
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={() => setSearch('')}
              placeholder="Name, complaint, room…"
              aria-label="Search patients"
              className="h-9 w-[210px] bg-card/40 text-[12px]"
            />
            <Button
              size="sm"
              className="h-9"
              onClick={() => {
                setEditing(null)
                setIntakeOpen(true)
              }}
              disabled={!canRegister}
              title={canRegister ? 'Register a patient (N)' : 'Observer role cannot register patients'}
            >
              <Plus className="size-4" />
              New patient
            </Button>
          </div>
        </div>

        <div className="mt-3">
          <BoardStats metrics={metrics} />
        </div>
      </header>

      <div className="shrink-0 px-4 pt-3 lg:px-6">
        <NextUpBanner patient={nextPatient} now={now} onOpen={setSelectedId} />
      </div>

      <div className="flex min-h-0 flex-1 gap-3 px-4 py-3 lg:px-6">
        {status === 'error' ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="max-w-sm rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
              <ShieldAlert className="mx-auto size-5 text-destructive" />
              <p className="mt-2 text-sm font-medium text-foreground">The board did not load</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{queryError}</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => window.location.reload()}>
                <RefreshCw className="size-3.5" />
                Reload
              </Button>
            </div>
          </div>
        ) : status === 'loading' ? (
          <BoardSkeleton />
        ) : patients.length === 0 ? (
          <EmptyBoard
            canRegister={canRegister}
            canSeed={canDisposition}
            seeding={seeding}
            onNew={() => {
              setEditing(null)
              setIntakeOpen(true)
            }}
            onSeed={loadDemoBoard}
          />
        ) : (
          <>
            <div className="no-scrollbar min-h-0 min-w-0 flex-1 overflow-x-auto pb-1">
              <div className="grid h-full min-w-[880px] grid-cols-4 gap-2">
                {PATIENT_STATUSES.map((laneStatus) => (
                  <BoardLane
                    key={laneStatus}
                    status={laneStatus}
                    patients={lanes[laneStatus]}
                    now={now}
                    canMove={canDisposition}
                    pendingId={movingId}
                    assignedNames={assignedNames}
                    viewersByPatient={viewersByPatient}
                    onOpen={setSelectedId}
                    onMove={movePatient}
                    onDragStart={() => undefined}
                    onDragEnd={() => undefined}
                  />
                ))}
              </div>
            </div>

            <BoardRail
              activities={activityRecords}
              users={users}
              peerCount={peers.length}
              inRoom={metrics.inRoom}
              now={now}
            />
          </>
        )}
      </div>

      {patients.length > 0 && search.trim() && filteredPatients.length === 0 && (
        <div className="flex items-center justify-center gap-2 pb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          <Filter className="size-3" />
          No patients match “{search}”
        </div>
      )}

      <IntakeDialog
        open={intakeOpen}
        patient={editing}
        onClose={() => {
          setIntakeOpen(false)
          setEditing(null)
        }}
        onSubmit={submitIntake}
      />

      {selected && (
        <PatientDrawer
          patient={selected}
          assignedName={selected.assignedTo ? assignedNames.get(selected.assignedTo) ?? null : null}
          viewers={viewersByPatient.get(selected.recordId) ?? []}
          physicians={physicians}
          canDisposition={canDisposition}
          canEdit={selectedCanEdit}
          now={now}
          onClose={() => setSelectedId(null)}
          onEdit={() => {
            setEditing(selected)
            setIntakeOpen(true)
          }}
          onDeleted={() => setSelectedId(null)}
        />
      )}
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-4 gap-2">
      {Array.from({ length: 4 }).map((_, lane) => (
        <div key={lane} className="flex min-h-0 flex-col rounded-lg border border-border/70 bg-shell-panel/40">
          <div className="border-b border-border/70 px-3 py-2.5">
            <div className="h-3 w-24 animate-pulse rounded-sm bg-muted" />
          </div>
          <div className="space-y-2 p-2">
            {Array.from({ length: 2 + (lane % 2) }).map((_, card) => (
              <div key={card} className="rounded-lg border border-border bg-card p-3">
                <div className="h-2.5 w-16 animate-pulse rounded-sm bg-muted" />
                <div className="mt-2 h-3.5 w-32 animate-pulse rounded-sm bg-muted" />
                <div className="mt-2 h-2.5 w-full animate-pulse rounded-sm bg-muted" />
                <div className="mt-1.5 h-2.5 w-2/3 animate-pulse rounded-sm bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyBoard({
  canRegister,
  canSeed,
  seeding,
  onNew,
  onSeed,
}: {
  canRegister: boolean
  canSeed: boolean
  seeding: boolean
  onNew: () => void
  onSeed: () => void
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="relative grid size-16 place-items-center rounded-2xl border border-border bg-shell-panel">
        <DoorOpen className="size-7 text-primary" />
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-background bg-success" />
      </div>
      <h2 className="mt-5 text-[22px] font-semibold tracking-[-0.02em] text-foreground">
        The board is quiet.
      </h2>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
        Register the first patient of the shift, or load a realistic demo board to see the live
        lanes and handoff briefs.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onNew} disabled={!canRegister} size="sm" className="h-9">
          <Plus className="size-4" />
          Register a patient
        </Button>
        {canSeed && (
          <Button variant="secondary" size="sm" className="h-9" loading={seeding} onClick={onSeed}>
            <Radio className="size-4" />
            Load demo board
          </Button>
        )}
      </div>
      <p className="mt-4 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground/50">
        Demo data is fictional · no PHI
      </p>
    </div>
  )
}
