/**
 * Server actions for the triage board.
 *
 * These are the app's only write path for patients. Each action verifies the
 * caller's role from the room's users collection and writes the audit row with
 * the same identity, so a client cannot fake a move by opening a socket.
 *
 * The tools handed to an action bypass per-record RBAC. Every handler below
 * checks the caller before touching a record.
 */

import { generateText } from 'ai'
import { z } from 'zod/v4'
import { createDeepSpaceAI, resolveAppRole } from 'deepspace/worker'
import type { ActionResult, ActionHandler, ActionTools } from 'deepspace/worker'
import type { Env } from '../../worker'
import {
  ACUITY_CONFIG,
  ACUITY_LEVELS,
  PATIENT_STATUSES,
  STATUS_CONFIG,
  type ActivityEntry,
  type Patient,
  type PatientIntakeInput,
  type PatientStatus,
  type Sex,
  type Vitals,
} from '../lib/triage'

type Action = ActionHandler<Env>

interface Actor {
  id: string
  name: string
  role: string
}

const vitalsSchema = z.object({
  hr: z.number().int().min(20).max(250).nullable(),
  sbp: z.number().int().min(40).max(260).nullable(),
  dbp: z.number().int().min(20).max(180).nullable(),
  rr: z.number().int().min(4).max(80).nullable(),
  spo2: z.number().int().min(50).max(100).nullable(),
  temp: z.number().min(30).max(45).nullable(),
})

const intakeSchema = z.object({
  name: z.string().trim().min(2, 'Enter the patient name.').max(80),
  age: z.number().int().min(0, 'Age must be 0–120.').max(120, 'Age must be 0–120.'),
  sex: z.enum(['F', 'M', 'X']),
  mrn: z.string().trim().max(32).optional(),
  chiefComplaint: z
    .string()
    .trim()
    .min(3, 'Describe the chief complaint.')
    .max(500),
  acuity: z.number().int().min(1).max(5),
  vitals: vitalsSchema,
  notes: z.string().trim().max(2000).optional(),
})

const updateIntakeSchema = intakeSchema.extend({
  patientId: z.string().min(1),
})

const updatePatientSchema = z
  .object({
    patientId: z.string().min(1),
    status: z.enum(PATIENT_STATUSES).optional(),
    room: z.string().trim().max(32).optional(),
    assignedTo: z.string().trim().max(64).nullable().optional(),
  })
  .refine(
    (value) =>
      value.status !== undefined || value.room !== undefined || value.assignedTo !== undefined,
    { message: 'Nothing to update.' },
  )

const patientIdSchema = z.object({ patientId: z.string().min(1) })

function fail(error: string, code?: string): ActionResult {
  return { success: false, error, ...(code ? { code } : {}) }
}

function parseWith<T>(schema: z.ZodType<T>, params: Record<string, unknown>):
  | { ok: true; data: T }
  | { ok: false; result: ActionResult } {
  const parsed = schema.safeParse(params)
  if (!parsed.success) {
    return { ok: false, result: fail(parsed.error.issues[0]?.message ?? 'Invalid request.') }
  }
  return { ok: true, data: parsed.data }
}

async function resolveActor(ctx: { userId: string; tools: ActionTools; env: Env }): Promise<Actor> {
  const [role, user] = await Promise.all([
    resolveAppRole(ctx.env, ctx.userId),
    ctx.tools.get<{ name?: string; email?: string }>('users', ctx.userId),
  ])
  const profile = user.success ? user.data.record.data : {}
  return {
    id: ctx.userId,
    name: (profile.name || profile.email || 'Clinician').trim(),
    role,
  }
}

async function writeActivity(
  tools: ActionTools,
  actor: Actor,
  patient: Pick<Patient, 'name'> & { recordId?: string },
  entry: {
    patientId: string
    action: ActivityEntry['action']
    summary: string
    fromStatus?: string
    toStatus?: string
    at?: string
  },
): Promise<void> {
  const row: ActivityEntry = {
    patientId: entry.patientId,
    patientName: patient.name,
    action: entry.action,
    summary: entry.summary,
    fromStatus: entry.fromStatus,
    toStatus: entry.toStatus,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    at: entry.at ?? new Date().toISOString(),
  }
  const result = await tools.create('activity', row as unknown as Record<string, unknown>)
  if (!result.success) console.warn('[triage] activity write failed:', result.error)
}

function cleanOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export const actions: Record<string, Action> = {
  /** Register a patient. Nurses and physicians may register. */
  createPatient: async (ctx) => {
    const parsed = parseWith(intakeSchema, ctx.params)
    if (!parsed.ok) return parsed.result
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin' && actor.role !== 'member') {
      return fail('Only clinical staff can register patients.')
    }

    const now = new Date().toISOString()
    const input = parsed.data as unknown as PatientIntakeInput
    const record: Patient = {
      name: input.name,
      age: input.age,
      sex: input.sex,
      mrn: cleanOptional(input.mrn),
      chiefComplaint: input.chiefComplaint,
      acuity: input.acuity,
      status: 'waiting',
      room: undefined,
      assignedTo: undefined,
      vitals: input.vitals,
      notes: cleanOptional(input.notes),
      arrivedAt: now,
      lastMovedAt: now,
      lastMovedBy: actor.name,
    }

    const created = await ctx.tools.create<Patient>('patients', record)
    if (!created.success) return created

    await writeActivity(ctx.tools, actor, record, {
      patientId: created.data.recordId,
      action: 'registered',
      summary: `Registered with ${ACUITY_CONFIG[input.acuity].label} · ${input.chiefComplaint}`,
      toStatus: 'waiting',
      at: now,
    })

    return { success: true, data: { recordId: created.data.recordId } }
  },

  /** Edit demographic / intake fields. Nurses may edit records they registered. */
  updatePatientIntake: async (ctx) => {
    const parsed = parseWith(updateIntakeSchema, ctx.params)
    if (!parsed.ok) return parsed.result
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin' && actor.role !== 'member') {
      return fail('Only clinical staff can edit intake.')
    }

    const current = await ctx.tools.get<Patient>('patients', parsed.data.patientId)
    if (!current.success) return current

    const isOwner = current.data.record.createdBy === actor.id
    if (actor.role !== 'admin' && !isOwner) {
      return fail('Nurses can only edit patients they registered.')
    }

    const input = parsed.data as unknown as PatientIntakeInput
    const patch: Partial<Patient> = {
      name: input.name,
      age: input.age,
      sex: input.sex,
      mrn: cleanOptional(input.mrn) ?? '',
      chiefComplaint: input.chiefComplaint,
      acuity: input.acuity,
      vitals: input.vitals,
      notes: cleanOptional(input.notes) ?? '',
    }

    const updated = await ctx.tools.update<Patient>('patients', parsed.data.patientId, patch)
    if (!updated.success) return updated

    await writeActivity(ctx.tools, actor, current.data.record.data, {
      patientId: parsed.data.patientId,
      action: 'updated',
      summary: 'Updated intake details',
      fromStatus: current.data.record.data.status,
      toStatus: current.data.record.data.status,
    })

    return { success: true, data: { recordId: parsed.data.patientId } }
  },

  /** Move a patient, assign a physician, or set a room. Physicians only. */
  updatePatient: async (ctx) => {
    const parsed = parseWith(updatePatientSchema, ctx.params)
    if (!parsed.ok) return parsed.result
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin') {
      return fail('Physician role required to move patients or change disposition.')
    }

    const current = await ctx.tools.get<Patient>('patients', parsed.data.patientId)
    if (!current.success) return current
    const patient = current.data.record.data
    const now = new Date().toISOString()
    const patch: Partial<Patient> = {}
    let nextStatus: PatientStatus | undefined
    let summary = ''
    let action: ActivityEntry['action'] = 'updated'

    if (parsed.data.status && parsed.data.status !== patient.status) {
      nextStatus = parsed.data.status
      patch.status = nextStatus
      patch.lastMovedAt = now
      patch.lastMovedBy = actor.name
      if (nextStatus === 'in-room' && !patient.firstSeenAt) patch.firstSeenAt = now
      if (nextStatus === 'discharged') {
        patch.dischargedAt = now
      } else if (patient.status === 'discharged') {
        patch.dischargedAt = ''
      }
      summary = `Moved from ${STATUS_CONFIG[patient.status].label} to ${STATUS_CONFIG[nextStatus].label}`
      action = nextStatus === 'discharged' ? 'discharged' : 'moved'
    }

    if (parsed.data.assignedTo !== undefined) {
      const assignedTo = parsed.data.assignedTo || ''
      if (assignedTo) {
        const physician = await ctx.tools.get<{ role?: string; name?: string }>('users', assignedTo)
        if (!physician.success || physician.data.record.data.role !== 'admin') {
          return fail('Assignments must be to a physician.')
        }
        patch.assignedTo = assignedTo
        summary = summary
          ? `${summary} · assigned to ${physician.data.record.data.name ?? 'physician'}`
          : `Assigned to ${physician.data.record.data.name ?? 'physician'}`
      } else {
        patch.assignedTo = ''
        summary = summary || 'Cleared the assigned physician'
      }
      if (action === 'updated') action = 'assigned'
    }

    if (parsed.data.room !== undefined) {
      patch.room = parsed.data.room
      summary = summary
        ? `${summary} · ${parsed.data.room || 'room cleared'}`
        : parsed.data.room
          ? `Moved to ${parsed.data.room}`
          : 'Cleared the room'
      if (action === 'updated') action = 'assigned'
    }

    if (!summary) return fail('Nothing changed.')

    const updated = await ctx.tools.update<Patient>('patients', parsed.data.patientId, patch)
    if (!updated.success) return updated

    await writeActivity(ctx.tools, actor, patient, {
      patientId: parsed.data.patientId,
      action,
      summary,
      fromStatus: patient.status,
      toStatus: nextStatus ?? patient.status,
      at: now,
    })

    return { success: true, data: { recordId: parsed.data.patientId } }
  },

  /** Generate a short, factual handoff brief. Any staff member may request it. */
  summarizePatient: async (ctx) => {
    const parsed = parseWith(patientIdSchema, ctx.params)
    if (!parsed.ok) return parsed.result
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin' && actor.role !== 'member') {
      return fail('Only clinical staff can request a handoff brief.')
    }

    const current = await ctx.tools.get<Patient>('patients', parsed.data.patientId)
    if (!current.success) return current
    const patient = current.data.record.data
    const now = new Date().toISOString()

    const lastGenerated = patient.aiSummaryAt ? Date.parse(patient.aiSummaryAt) : 0
    if (Date.now() - lastGenerated < 15_000) {
      return fail('A brief was generated seconds ago. Give it a moment before regenerating.')
    }

    const prompt = buildSummaryPrompt(patient)
    let summary = ''
    try {
      const ai = createDeepSpaceAI(ctx.env, 'anthropic')
      // 4.5 is a fast, non-reasoning summarizer: no thinking budget can swallow
      // the short handoff output. Newer Claude 5 models default to reasoning.
      const result = await generateText({
        model: ai('claude-haiku-4-5'),
        prompt,
        maxOutputTokens: 700,
      })
      summary = result.text.trim()
    } catch (error) {
      console.error('[triage] AI summary failed:', error instanceof Error ? error.message : error)
      return fail('The handoff brief service is unavailable right now. Try again in a moment.')
    }

    if (!summary) return fail('The model returned an empty brief. Try again.')

    const updated = await ctx.tools.update<Patient>('patients', parsed.data.patientId, {
      aiSummary: summary.slice(0, 2000),
      aiSummaryAt: now,
      aiSummaryBy: actor.name,
    })
    if (!updated.success) return updated

    await writeActivity(ctx.tools, actor, patient, {
      patientId: parsed.data.patientId,
      action: 'summarized',
      summary: 'Generated an AI handoff brief',
      fromStatus: patient.status,
      toStatus: patient.status,
      at: now,
    })

    return { success: true, data: { summary, at: now, by: actor.name } }
  },

  /**
   * Seed a realistic board for the first-run demo. Any clinical staff member
   * may load it, but only while the board is empty — this is a demo utility,
   * not a clinical action, so it does not need a physician.
   */
  seedDemoBoard: async (ctx) => {
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin' && actor.role !== 'member') {
      return fail('Only clinical staff can load the demo board.')
    }

    const existing = await ctx.tools.query<Patient>('patients', { limit: 1 })
    if (!existing.success) return existing
    if (existing.data.count > 0) return fail('The board already has patients.')

    // Seeded move rows need a physician name, even when a nurse loads the
    // demo. Use a real physician if one is in the roster; otherwise use a
    // fictional attending so the board reads coherently. Assignment stays
    // unassigned when no real physician exists.
    const roster = await ctx.tools.query<{ name?: string; email?: string }>('users', {
      where: { role: 'admin' },
      limit: 1,
    })
    const physicianRecord = roster.success ? roster.data.records[0] : undefined
    const physician: Actor = physicianRecord
      ? {
          id: physicianRecord.recordId,
          name: (physicianRecord.data.name || physicianRecord.data.email || 'Attending').trim(),
          role: 'admin',
        }
      : { id: 'demo-attending', name: 'Dr. Lena Ortiz', role: 'admin' }

    const now = Date.now()
    const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
    const demoPatients: Array<Patient & { doorMinutes?: number; movedMinutesAgo?: number }> = [
      {
        name: 'Maya Rodriguez',
        age: 34,
        sex: 'F',
        mrn: 'MRN-4471',
        chiefComplaint: 'Crushing substernal chest pain radiating to the left arm, diaphoretic.',
        acuity: 1,
        status: 'in-room',
        room: 'Bay 2',
        assignedTo: physicianRecord?.recordId,
        vitals: { hr: 118, sbp: 152, dbp: 94, rr: 24, spo2: 94, temp: 36.8 },
        notes: 'ECG at 14:22 shows ST elevation in II, III, aVF. Cath lab notified.',
        arrivedAt: minutesAgo(14),
        firstSeenAt: minutesAgo(11),
        lastMovedAt: minutesAgo(11),
        lastMovedBy: actor.name,
      },
      {
        name: 'Harold Whitfield',
        age: 71,
        sex: 'M',
        mrn: 'MRN-2210',
        chiefComplaint: 'Sudden onset left-sided weakness and slurred speech, onset 35 minutes ago.',
        acuity: 1,
        status: 'in-room',
        room: 'Bay 1',
        assignedTo: physicianRecord?.recordId,
        vitals: { hr: 88, sbp: 186, dbp: 102, rr: 18, spo2: 96, temp: 36.6 },
        notes: 'Stroke alert activated. Last known well 35 min ago. CT in progress.',
        arrivedAt: minutesAgo(22),
        firstSeenAt: minutesAgo(20),
        lastMovedAt: minutesAgo(20),
        lastMovedBy: actor.name,
      },
      {
        name: 'Priya Nair',
        age: 28,
        sex: 'F',
        mrn: 'MRN-8830',
        chiefComplaint: 'Severe right lower quadrant pain with nausea and low-grade fever.',
        acuity: 2,
        status: 'waiting',
        vitals: { hr: 104, sbp: 118, dbp: 72, rr: 20, spo2: 99, temp: 38.1 },
        notes: 'Pain 8/10, worse with movement. Last oral intake 6 hours ago.',
        arrivedAt: minutesAgo(26),
        lastMovedAt: minutesAgo(26),
        lastMovedBy: actor.name,
      },
      {
        name: 'Elena Petrova',
        age: 62,
        sex: 'F',
        mrn: 'MRN-1092',
        chiefComplaint: 'Shortness of breath and productive cough; SpO₂ 91% on room air.',
        acuity: 2,
        status: 'triaged',
        room: '',
        vitals: { hr: 96, sbp: 134, dbp: 78, rr: 26, spo2: 91, temp: 38.4 },
        notes: 'Needs 2L nasal cannula to maintain 94%. Chest X-ray ordered.',
        arrivedAt: minutesAgo(38),
        firstSeenAt: minutesAgo(24),
        lastMovedAt: minutesAgo(24),
        lastMovedBy: actor.name,
      },
      {
        name: 'Marcus Bell',
        age: 45,
        sex: 'M',
        mrn: 'MRN-6653',
        chiefComplaint: 'Laceration to the right forearm from a kitchen knife; bleeding controlled.',
        acuity: 3,
        status: 'waiting',
        vitals: { hr: 82, sbp: 128, dbp: 80, rr: 16, spo2: 99, temp: 36.7 },
        notes: 'Tetanus status unknown. Distal pulses intact.',
        arrivedAt: minutesAgo(47),
        lastMovedAt: minutesAgo(47),
        lastMovedBy: actor.name,
      },
      {
        name: 'Diego Santos',
        age: 19,
        sex: 'M',
        mrn: 'MRN-3318',
        chiefComplaint: 'Right ankle injury after basketball; unable to bear weight.',
        acuity: 4,
        status: 'waiting',
        vitals: { hr: 74, sbp: 122, dbp: 76, rr: 14, spo2: 99, temp: 36.5 },
        notes: 'Swelling over the lateral malleolus. Ice applied.',
        arrivedAt: minutesAgo(63),
        lastMovedAt: minutesAgo(63),
        lastMovedBy: actor.name,
      },
      {
        name: 'June Park',
        age: 8,
        sex: 'F',
        mrn: 'MRN-7741',
        chiefComplaint: 'Fever 39.2°C and right ear pain; tugging at the ear.',
        acuity: 3,
        status: 'discharged',
        room: 'Bay 4',
        assignedTo: physicianRecord?.recordId,
        vitals: { hr: 112, sbp: 104, dbp: 64, rr: 22, spo2: 98, temp: 39.2 },
        notes: 'Given antipyretic. Discharged with outpatient follow-up.',
        arrivedAt: minutesAgo(95),
        firstSeenAt: minutesAgo(81),
        lastMovedAt: minutesAgo(38),
        lastMovedBy: actor.name,
        dischargedAt: minutesAgo(38),
      },
    ]

    let created = 0
    for (const demo of demoPatients) {
      const record: Patient = {
        name: demo.name,
        age: demo.age,
        sex: demo.sex,
        mrn: demo.mrn,
        chiefComplaint: demo.chiefComplaint,
        acuity: demo.acuity,
        status: demo.status,
        room: demo.room,
        assignedTo: demo.assignedTo,
        vitals: demo.vitals,
        notes: demo.notes,
        arrivedAt: demo.arrivedAt,
        lastMovedAt: demo.lastMovedAt,
        lastMovedBy: demo.status === 'waiting' ? actor.name : physician.name,
        firstSeenAt: demo.firstSeenAt,
        dischargedAt: demo.dischargedAt,
      }
      const result = await ctx.tools.create<Patient>('patients', record)
      if (!result.success) return result
      created += 1

      await writeActivity(ctx.tools, actor, record, {
        patientId: result.data.recordId,
        action: 'registered',
        summary: `Registered with ${ACUITY_CONFIG[demo.acuity].label} · ${demo.chiefComplaint}`,
        toStatus: 'waiting',
        at: demo.arrivedAt,
      })
      if (demo.status !== 'waiting') {
        await writeActivity(ctx.tools, physician, record, {
          patientId: result.data.recordId,
          action: demo.status === 'discharged' ? 'discharged' : 'moved',
          summary:
            demo.status === 'discharged'
              ? 'Discharged home with follow-up'
              : `Moved from Waiting to ${STATUS_CONFIG[demo.status].label}`,
          fromStatus: 'waiting',
          toStatus: demo.status,
          at: demo.lastMovedAt ?? demo.arrivedAt,
        })
      }
    }

    return { success: true, data: { created } }
  },

  /** Remove a patient record. Physicians only; the audit row is kept. */
  deletePatient: async (ctx) => {
    const parsed = parseWith(patientIdSchema, ctx.params)
    if (!parsed.ok) return parsed.result
    const actor = await resolveActor(ctx)
    if (actor.role !== 'admin') return fail('Physician role required to remove a patient.')

    const current = await ctx.tools.get<Patient>('patients', parsed.data.patientId)
    if (!current.success) return current

    const removed = await ctx.tools.remove('patients', parsed.data.patientId)
    if (!removed.success) return removed

    await writeActivity(ctx.tools, actor, current.data.record.data, {
      patientId: parsed.data.patientId,
      action: 'deleted',
      summary: 'Removed the patient record',
      fromStatus: current.data.record.data.status,
      toStatus: '',
    })

    return { success: true, data: { recordId: parsed.data.patientId } }
  },
}

function buildSummaryPrompt(patient: Patient): string {
  const vitals = formatVitals(patient.vitals)
  return [
    'You are an emergency department handoff assistant. Write a short, factual brief for the clinician picking up this patient.',
    'Use exactly these three lines, each on its own line, plain text, no markdown:',
    'Presentation: one sentence combining age/sex, chief complaint and the most important vital sign.',
    'Watch for: 1–2 red flags, likely trajectories, or missing data points.',
    'Next: 1–2 immediate practical steps for the receiving clinician.',
    'Rules: never invent values, never state a definitive diagnosis, keep the whole brief under 90 words, and flag missing vitals explicitly.',
    '',
    `Patient: ${patient.name}, ${patient.age}${patient.sex}`,
    `Acuity: ${ACUITY_CONFIG[patient.acuity].label} (${ACUITY_CONFIG[patient.acuity].name})`,
    `Status: ${STATUS_CONFIG[patient.status].label}${patient.room ? ` · ${patient.room}` : ''}`,
    `Chief complaint: ${patient.chiefComplaint}`,
    `Vitals: ${vitals}`,
    `Notes: ${patient.notes?.trim() || 'none recorded'}`,
    `Waiting since arrival: ${Math.max(0, Math.round((Date.now() - Date.parse(patient.arrivedAt)) / 60_000))} minutes`,
  ].join('\n')
}

function formatVitals(vitals: Vitals | undefined): string {
  if (!vitals) return 'none recorded'
  const parts: string[] = []
  if (vitals.hr != null) parts.push(`HR ${vitals.hr} bpm`)
  if (vitals.sbp != null && vitals.dbp != null) parts.push(`BP ${vitals.sbp}/${vitals.dbp} mmHg`)
  if (vitals.rr != null) parts.push(`RR ${vitals.rr}/min`)
  if (vitals.spo2 != null) parts.push(`SpO2 ${vitals.spo2}%`)
  if (vitals.temp != null) parts.push(`Temp ${vitals.temp} C`)
  return parts.length ? parts.join(', ') : 'none recorded'
}

// Keep the union imported so the schema and UI share one source of truth.
export const SEX_VALUES: readonly Sex[] = ['F', 'M', 'X']
export const ACUITY_VALUES = ACUITY_LEVELS
