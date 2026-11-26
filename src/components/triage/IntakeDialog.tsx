import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Activity, HeartPulse } from 'lucide-react'
import {
  ACUITY_CONFIG,
  ACUITY_LEVELS,
  EMPTY_VITALS,
  SEXES,
  type AcuityLevel,
  type Patient,
  type PatientIntakeInput,
  type Sex,
  type Vitals,
} from '@/lib/triage'
import { cn } from '@/lib/utils'
import {
  Button,
  Input,
  Label,
  Modal,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'

interface IntakeDialogProps {
  open: boolean
  onClose: () => void
  patient?: Patient | null
  onSubmit: (input: PatientIntakeInput) => Promise<void>
}

interface VitalsForm {
  hr: string
  sbp: string
  dbp: string
  rr: string
  spo2: string
  temp: string
}

interface FormState {
  name: string
  age: string
  sex: Sex
  mrn: string
  chiefComplaint: string
  acuity: AcuityLevel
  vitals: VitalsForm
  notes: string
}

const EMPTY_FORM: FormState = {
  name: '',
  age: '',
  sex: 'F',
  mrn: '',
  chiefComplaint: '',
  acuity: 3,
  vitals: { hr: '', sbp: '', dbp: '', rr: '', spo2: '', temp: '' },
  notes: '',
}

function toForm(patient?: Patient | null): FormState {
  if (!patient) return EMPTY_FORM
  const vitals = patient.vitals ?? EMPTY_VITALS
  return {
    name: patient.name,
    age: String(patient.age),
    sex: patient.sex,
    mrn: patient.mrn ?? '',
    chiefComplaint: patient.chiefComplaint,
    acuity: patient.acuity,
    vitals: {
      hr: vitals.hr != null ? String(vitals.hr) : '',
      sbp: vitals.sbp != null ? String(vitals.sbp) : '',
      dbp: vitals.dbp != null ? String(vitals.dbp) : '',
      rr: vitals.rr != null ? String(vitals.rr) : '',
      spo2: vitals.spo2 != null ? String(vitals.spo2) : '',
      temp: vitals.temp != null ? String(vitals.temp) : '',
    },
    notes: patient.notes ?? '',
  }
}

function numeric(value: string, label: string): number | null {
  if (!value.trim()) return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`)
  return parsed
}

function toVitals(form: VitalsForm): Vitals {
  return {
    hr: numeric(form.hr, 'Heart rate'),
    sbp: numeric(form.sbp, 'Systolic pressure'),
    dbp: numeric(form.dbp, 'Diastolic pressure'),
    rr: numeric(form.rr, 'Respiratory rate'),
    spo2: numeric(form.spo2, 'SpO₂'),
    temp: numeric(form.temp, 'Temperature'),
  }
}

export function IntakeDialog({ open, onClose, patient, onSubmit }: IntakeDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(patient))
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const editing = Boolean(patient)

  useEffect(() => {
    if (!open) return
    setForm(toForm(patient))
    setError(null)
    setSubmitting(false)
  }, [open, patient])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function setVital(key: keyof VitalsForm, value: string) {
    setForm((current) => ({ ...current, vitals: { ...current.vitals, [key]: value } }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const name = form.name.trim()
    const complaint = form.chiefComplaint.trim()
    const age = Number(form.age)
    if (name.length < 2) return setError('Enter the patient name.')
    if (!Number.isFinite(age) || age < 0 || age > 120) return setError('Age must be between 0 and 120.')
    if (complaint.length < 3) return setError('Describe the chief complaint.')

    let vitals: Vitals
    try {
      vitals = toVitals(form.vitals)
    } catch (cause) {
      return setError(cause instanceof Error ? cause.message : 'Check the vital signs.')
    }

    setSubmitting(true)
    try {
      await onSubmit({
        name,
        age,
        sex: form.sex,
        mrn: form.mrn.trim() || undefined,
        chiefComplaint: complaint,
        acuity: form.acuity,
        vitals,
        notes: form.notes.trim() || undefined,
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this patient.')
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="xl" className="sm:max-w-2xl">
      <Modal.Header>
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md border border-primary/25 bg-primary/10">
            <HeartPulse className="size-3.5 text-primary" />
          </span>
          <Modal.Title>{editing ? 'Edit intake' : 'Register a patient'}</Modal.Title>
        </div>
        <Modal.Description>
          {editing
            ? 'Update demographics, vitals and the working note. Every change is recorded.'
            : 'Registration puts the patient in Waiting. A physician moves them through the board.'}
        </Modal.Description>
      </Modal.Header>

      <Modal.Body className="space-y-5 pr-1">
        <form id="intake-form" onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_88px_88px]">
            <div className="space-y-1.5">
              <Label htmlFor="patient-name">Patient name</Label>
              <Input
                id="patient-name"
                value={form.name}
                onChange={(event) => set('name', event.target.value)}
                placeholder="e.g. Maya Rodriguez"
                autoFocus
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="patient-age">Age</Label>
              <Input
                id="patient-age"
                type="number"
                inputMode="numeric"
                min={0}
                max={120}
                value={form.age}
                onChange={(event) => set('age', event.target.value)}
                placeholder="34"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Sex</Label>
              <Select value={form.sex} onValueChange={(value) => set('sex', value as Sex)}>
                <SelectTrigger aria-label="Sex">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEXES.map((sex) => (
                    <SelectItem key={sex} value={sex}>
                      {sex === 'F' ? 'Female' : sex === 'M' ? 'Male' : 'Other'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <div className="space-y-1.5">
              <Label htmlFor="patient-mrn">MRN</Label>
              <Input
                id="patient-mrn"
                value={form.mrn}
                onChange={(event) => set('mrn', event.target.value)}
                placeholder="Optional"
                maxLength={32}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Acuity</Label>
              <div className="flex gap-1" role="group" aria-label="Acuity">
                {ACUITY_LEVELS.map((level) => {
                  const config = ACUITY_CONFIG[level]
                  const selected = form.acuity === level
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => set('acuity', level)}
                      aria-pressed={selected}
                      title={`${config.label} · ${config.name}`}
                      className={cn(
                        'h-10 flex-1 rounded-md border font-mono text-[11px] transition-colors',
                        selected
                          ? cn(config.border, config.bg, config.text)
                          : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                      )}
                    >
                      {level}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="patient-complaint">Chief complaint</Label>
            <Textarea
              id="patient-complaint"
              value={form.chiefComplaint}
              onChange={(event) => set('chiefComplaint', event.target.value)}
              placeholder="What brought the patient in? Include onset and key details."
              rows={3}
              maxLength={500}
            />
            <p className="text-right font-mono text-[9px] text-muted-foreground">
              {form.chiefComplaint.length}/500
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background/40 p-3">
            <div className="mb-2.5 flex items-center gap-2">
              <Activity className="size-3.5 text-primary" />
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                Vitals · on arrival
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
              <VitalInput label="HR" unit="bpm" value={form.vitals.hr} onChange={(v) => setVital('hr', v)} />
              <VitalInput label="SBP" unit="mmHg" value={form.vitals.sbp} onChange={(v) => setVital('sbp', v)} />
              <VitalInput label="DBP" unit="mmHg" value={form.vitals.dbp} onChange={(v) => setVital('dbp', v)} />
              <VitalInput label="RR" unit="/min" value={form.vitals.rr} onChange={(v) => setVital('rr', v)} />
              <VitalInput label="SpO₂" unit="%" value={form.vitals.spo2} onChange={(v) => setVital('spo2', v)} />
              <VitalInput label="Temp" unit="°C" value={form.vitals.temp} onChange={(v) => setVital('temp', v)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="patient-notes">Working note</Label>
            <Textarea
              id="patient-notes"
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="Optional clinical context for the next clinician."
              rows={2}
              maxLength={2000}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </div>
          )}
        </form>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" form="intake-form" loading={submitting}>
          {editing ? 'Save intake' : 'Register patient'}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

function VitalInput({
  label,
  unit,
  value,
  onChange,
}: {
  label: string
  unit: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-1">
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </span>
        <span className="font-mono text-[8px] text-muted-foreground/60">{unit}</span>
      </span>
      <Input
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 px-2 font-mono text-[12px]"
        placeholder="—"
      />
    </label>
  )
}
