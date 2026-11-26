/**
 * Shared triage domain model.
 *
 * Imported by both the worker actions and the React app, so this file must
 * stay runtime-neutral: types, constants and pure helpers only.
 */

export const PATIENT_STATUSES = ['waiting', 'triaged', 'in-room', 'discharged'] as const
export type PatientStatus = (typeof PATIENT_STATUSES)[number]

export const ACUITY_LEVELS = [1, 2, 3, 4, 5] as const
export type AcuityLevel = (typeof ACUITY_LEVELS)[number]

export const SEXES = ['F', 'M', 'X'] as const
export type Sex = (typeof SEXES)[number]

export const ACTIVITY_ACTIONS = [
  'registered',
  'moved',
  'assigned',
  'updated',
  'summarized',
  'discharged',
  'deleted',
] as const
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export interface Vitals {
  hr: number | null
  sbp: number | null
  dbp: number | null
  rr: number | null
  spo2: number | null
  temp: number | null
}

export interface Patient {
  [key: string]: unknown
  name: string
  age: number
  sex: Sex
  mrn?: string
  chiefComplaint: string
  acuity: AcuityLevel
  status: PatientStatus
  room?: string
  assignedTo?: string
  vitals: Vitals
  notes?: string
  aiSummary?: string
  aiSummaryAt?: string
  aiSummaryBy?: string
  arrivedAt: string
  lastMovedAt?: string
  lastMovedBy?: string
  firstSeenAt?: string
  dischargedAt?: string
}

export interface PatientIntakeInput {
  [key: string]: unknown
  name: string
  age: number
  sex: Sex
  mrn?: string
  chiefComplaint: string
  acuity: AcuityLevel
  vitals: Vitals
  notes?: string
}

export interface ActivityEntry {
  patientId: string
  patientName: string
  action: ActivityAction
  summary: string
  fromStatus?: string
  toStatus?: string
  actorId: string
  actorName: string
  actorRole: string
  at: string
}

export interface StatusConfig {
  label: string
  short: string
  code: string
  color: string
  text: string
  bg: string
  border: string
  dot: string
  description: string
}

export const STATUS_CONFIG: Record<PatientStatus, StatusConfig> = {
  waiting: {
    label: 'Waiting',
    short: 'Wait',
    code: '01',
    color: '#f5b74a',
    text: 'text-[#f5b74a]',
    bg: 'bg-[#f5b74a]/10',
    border: 'border-[#f5b74a]/30',
    dot: 'bg-[#f5b74a]',
    description: 'Registered, not yet assessed',
  },
  triaged: {
    label: 'Triaged',
    short: 'Triage',
    code: '02',
    color: '#6aa9ff',
    text: 'text-[#6aa9ff]',
    bg: 'bg-[#6aa9ff]/10',
    border: 'border-[#6aa9ff]/30',
    dot: 'bg-[#6aa9ff]',
    description: 'Assessed and waiting for a bed',
  },
  'in-room': {
    label: 'In room',
    short: 'In room',
    code: '03',
    color: '#57d6a1',
    text: 'text-[#57d6a1]',
    bg: 'bg-[#57d6a1]/10',
    border: 'border-[#57d6a1]/30',
    dot: 'bg-[#57d6a1]',
    description: 'Actively being treated',
  },
  discharged: {
    label: 'Discharged',
    short: 'Closed',
    code: '04',
    color: '#8ba096',
    text: 'text-[#8ba096]',
    bg: 'bg-[#8ba096]/10',
    border: 'border-[#8ba096]/30',
    dot: 'bg-[#8ba096]',
    description: 'Disposition complete',
  },
}

export interface AcuityConfig {
  label: string
  name: string
  color: string
  text: string
  bg: string
  border: string
  bar: string
  /** Minutes a patient can wait before the board flags the wait. */
  targetMinutes: number
}

export const ACUITY_CONFIG: Record<AcuityLevel, AcuityConfig> = {
  1: {
    label: 'ESI 1',
    name: 'Resuscitation',
    color: '#ff6b6b',
    text: 'text-[#ff6b6b]',
    bg: 'bg-[#ff6b6b]/12',
    border: 'border-[#ff6b6b]/40',
    bar: 'bg-[#ff6b6b]',
    targetMinutes: 0,
  },
  2: {
    label: 'ESI 2',
    name: 'Emergent',
    color: '#ff9f5a',
    text: 'text-[#ff9f5a]',
    bg: 'bg-[#ff9f5a]/12',
    border: 'border-[#ff9f5a]/40',
    bar: 'bg-[#ff9f5a]',
    targetMinutes: 10,
  },
  3: {
    label: 'ESI 3',
    name: 'Urgent',
    color: '#f2c94c',
    text: 'text-[#f2c94c]',
    bg: 'bg-[#f2c94c]/12',
    border: 'border-[#f2c94c]/40',
    bar: 'bg-[#f2c94c]',
    targetMinutes: 30,
  },
  4: {
    label: 'ESI 4',
    name: 'Less urgent',
    color: '#6fc3df',
    text: 'text-[#6fc3df]',
    bg: 'bg-[#6fc3df]/12',
    border: 'border-[#6fc3df]/40',
    bar: 'bg-[#6fc3df]',
    targetMinutes: 60,
  },
  5: {
    label: 'ESI 5',
    name: 'Non-urgent',
    color: '#9fb8ad',
    text: 'text-[#9fb8ad]',
    bg: 'bg-[#9fb8ad]/12',
    border: 'border-[#9fb8ad]/40',
    bar: 'bg-[#9fb8ad]',
    targetMinutes: 120,
  },
}

export interface ClinicalRoleConfig {
  label: string
  short: string
  description: string
  canDisposition: boolean
  canRegister: boolean
}

export const CLINICAL_ROLE_CONFIG: Record<string, ClinicalRoleConfig> = {
  admin: {
    label: 'Physician',
    short: 'MD',
    description: 'Moves patients through the board and manages the care team.',
    canDisposition: true,
    canRegister: true,
  },
  member: {
    label: 'Nurse',
    short: 'RN',
    description: 'Registers patients, records intake and vitals, requests handoff briefs.',
    canDisposition: false,
    canRegister: true,
  },
  viewer: {
    label: 'Observer',
    short: 'OBS',
    description: 'Read-only access to the live board and activity log.',
    canDisposition: false,
    canRegister: false,
  },
}

export function clinicalRole(role: string | undefined | null): ClinicalRoleConfig {
  return (role && CLINICAL_ROLE_CONFIG[role]) || CLINICAL_ROLE_CONFIG.viewer
}

export const EMPTY_VITALS: Vitals = {
  hr: null,
  sbp: null,
  dbp: null,
  rr: null,
  spo2: null,
  temp: null,
}

export function parseIso(value: string | undefined | null): number | null {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : null
}

/** Compact duration: <1m, 8m, 1h 06m, 2d 3h. */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0m'
  const totalMinutes = Math.floor(ms / 60_000)
  if (totalMinutes < 1) return '<1m'
  if (totalMinutes < 60) return `${totalMinutes}m`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours < 24) return minutes ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  return `${days}d ${hours % 24}h`
}

export function elapsedMs(iso: string | undefined | null, now: number): number {
  const started = parseIso(iso)
  if (started === null) return 0
  return Math.max(0, now - started)
}

/** Waiting clock: time since arrival while waiting/triaged, time in current state after that. */
export function boardClockMinutes(patient: Patient, now: number): number {
  const anchor =
    patient.status === 'waiting'
      ? patient.arrivedAt
      : patient.status === 'discharged'
        ? patient.dischargedAt ?? patient.lastMovedAt ?? patient.arrivedAt
        : patient.lastMovedAt ?? patient.arrivedAt
  return Math.floor(elapsedMs(anchor, now) / 60_000)
}

export function isOverdue(patient: Patient, now: number): boolean {
  if (patient.status !== 'waiting' && patient.status !== 'triaged') return false
  const target = ACUITY_CONFIG[patient.acuity].targetMinutes
  return boardClockMinutes(patient, now) > Math.max(target + 10, 15)
}

export function relativeTime(iso: string, now: number): string {
  const then = parseIso(iso)
  if (then === null) return ''
  const diff = Math.max(0, now - then)
  if (diff < 45_000) return 'just now'
  return `${formatDuration(diff)} ago`
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDateLong(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatTimeOfDay(iso: string): string {
  const ms = parseIso(iso)
  if (ms === null) return '—'
  return formatClock(new Date(ms))
}

export function isSameLocalDay(iso: string | undefined, now: number): boolean {
  const ms = parseIso(iso)
  if (ms === null) return false
  const a = new Date(ms)
  const b = new Date(now)
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function startOfLocalDay(now: number): number {
  const date = new Date(now)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export function shiftLabel(now: number): string {
  const hour = new Date(now).getHours()
  if (hour >= 7 && hour < 19) return 'Day shift · 07:00–19:00'
  return 'Night shift · 19:00–07:00'
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function patientSubtitle(patient: Patient): string {
  return `${patient.age}${patient.sex}${patient.mrn ? ` · ${patient.mrn}` : ''}`
}

export function vitalsSummary(vitals: Vitals | undefined): string {
  if (!vitals) return 'No vitals recorded'
  const parts: string[] = []
  if (vitals.hr != null) parts.push(`HR ${vitals.hr}`)
  if (vitals.sbp != null && vitals.dbp != null) parts.push(`BP ${vitals.sbp}/${vitals.dbp}`)
  if (vitals.rr != null) parts.push(`RR ${vitals.rr}`)
  if (vitals.spo2 != null) parts.push(`SpO₂ ${vitals.spo2}%`)
  if (vitals.temp != null) parts.push(`T ${vitals.temp}°C`)
  return parts.length ? parts.join(' · ') : 'No vitals recorded'
}

export function hasVitals(vitals: Vitals | undefined): boolean {
  if (!vitals) return false
  return Object.values(vitals).some((value) => value != null)
}

export function sortForBoard(a: Patient, b: Patient): number {
  return a.acuity - b.acuity || Date.parse(a.arrivedAt) - Date.parse(b.arrivedAt)
}

/** The next patient a physician should pick up. */
export function nextUp(patients: Patient[]): Patient | null {
  const waiting = patients.filter((p) => p.status === 'waiting' || p.status === 'triaged')
  return waiting.sort(sortForBoard)[0] ?? null
}
