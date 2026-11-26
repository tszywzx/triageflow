/**
 * Activity — append-only audit trail for every board move.
 *
 * Rows are written by server actions only; clients can read the trail but
 * cannot forge a move or rewrite history.
 */

import type { CollectionSchema } from 'deepspace/schema'
import { ACTIVITY_ACTIONS } from '../lib/triage'

export const activitySchema: CollectionSchema = {
  name: 'activity',
  columns: [
    { name: 'patientId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'patientName', storage: 'text', interpretation: 'plain', required: true },
    {
      name: 'action',
      storage: 'text',
      interpretation: { kind: 'select', options: [...ACTIVITY_ACTIONS] },
      required: true,
    },
    { name: 'summary', storage: 'text', interpretation: 'plain', required: true },
    { name: 'fromStatus', storage: 'text', interpretation: 'plain' },
    { name: 'toStatus', storage: 'text', interpretation: 'plain' },
    { name: 'actorId', storage: 'text', interpretation: 'plain', required: true },
    { name: 'actorName', storage: 'text', interpretation: 'plain', required: true },
    { name: 'actorRole', storage: 'text', interpretation: 'plain' },
    { name: 'at', storage: 'text', interpretation: 'plain', required: true },
  ],
  permissions: {
    viewer: { read: true, create: false, update: false, delete: false },
    member: { read: true, create: false, update: false, delete: false },
    admin: { read: true, create: false, update: false, delete: false },
  },
}
