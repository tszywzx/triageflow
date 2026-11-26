/**
 * Patients — the live ED board.
 *
 * Writes are intentionally closed to every client role. Registration, intake
 * edits and status moves run through server actions (src/actions/index.ts),
 * which authorize the caller against their app role and write the activity
 * trail in the same round-trip. The DO still enforces the read policy for every
 * connected screen.
 */

import type { CollectionSchema } from 'deepspace/schema'
import { PATIENT_STATUSES, SEXES } from '../lib/triage'

export const patientsSchema: CollectionSchema = {
  name: 'patients',
  columns: [
    { name: 'name', storage: 'text', interpretation: 'plain', required: true },
    { name: 'age', storage: 'number', interpretation: 'plain', required: true },
    { name: 'sex', storage: 'text', interpretation: { kind: 'select', options: [...SEXES] } },
    { name: 'mrn', storage: 'text', interpretation: 'plain' },
    { name: 'chiefComplaint', storage: 'text', interpretation: 'plain', required: true },
    { name: 'acuity', storage: 'number', interpretation: 'plain', required: true },
    {
      name: 'status',
      storage: 'text',
      interpretation: { kind: 'select', options: [...PATIENT_STATUSES] },
      required: true,
      default: 'waiting',
    },
    { name: 'room', storage: 'text', interpretation: 'plain' },
    { name: 'assignedTo', storage: 'text', interpretation: 'plain' },
    { name: 'vitals', storage: 'text', interpretation: { kind: 'json' }, required: true },
    { name: 'notes', storage: 'text', interpretation: 'plain' },
    { name: 'aiSummary', storage: 'text', interpretation: 'plain' },
    { name: 'aiSummaryAt', storage: 'text', interpretation: 'plain' },
    { name: 'aiSummaryBy', storage: 'text', interpretation: 'plain' },
    { name: 'arrivedAt', storage: 'text', interpretation: 'plain', required: true },
    { name: 'lastMovedAt', storage: 'text', interpretation: 'plain' },
    { name: 'lastMovedBy', storage: 'text', interpretation: 'plain' },
    { name: 'firstSeenAt', storage: 'text', interpretation: 'plain' },
    { name: 'dischargedAt', storage: 'text', interpretation: 'plain' },
  ],
  permissions: {
    viewer: { read: true, create: false, update: false, delete: false },
    member: { read: true, create: false, update: false, delete: false },
    // Even admins write through actions. Closing the client path entirely is
    // what makes the audit trail trustworthy: there is no browser write that
    // can skip the role check or the activity row.
    admin: { read: true, create: false, update: false, delete: false },
  },
}
