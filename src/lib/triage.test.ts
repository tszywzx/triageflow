import { describe, expect, it } from 'vitest'
import {
  EMPTY_VITALS,
  boardClockMinutes,
  formatDuration,
  isOverdue,
  nextUp,
  sortForBoard,
  type Patient,
} from './triage'

const NOW = Date.parse('2026-01-01T12:00:00.000Z')

function patient(overrides: Partial<Patient>): Patient {
  return {
    name: 'Test Patient',
    age: 40,
    sex: 'F',
    chiefComplaint: 'Test complaint',
    acuity: 3,
    status: 'waiting',
    vitals: EMPTY_VITALS,
    arrivedAt: new Date(NOW - 20 * 60_000).toISOString(),
    ...overrides,
  }
}

describe('triage helpers', () => {
  it('formats durations compactly', () => {
    expect(formatDuration(30_000)).toBe('<1m')
    expect(formatDuration(8 * 60_000)).toBe('8m')
    expect(formatDuration(66 * 60_000)).toBe('1h 06m')
    expect(formatDuration(26 * 60 * 60_000)).toBe('1d 2h')
  })

  it('sorts the queue by acuity, then arrival', () => {
    const older = patient({ name: 'Older', acuity: 2 })
    const newer = patient({
      name: 'Newer',
      acuity: 2,
      arrivedAt: new Date(NOW - 5 * 60_000).toISOString(),
    })
    const critical = patient({ name: 'Critical', acuity: 1 })
    expect([older, newer, critical].sort(sortForBoard).map((row) => row.name)).toEqual([
      'Critical',
      'Older',
      'Newer',
    ])
  })

  it('flags a wait only once it passes the acuity target plus grace', () => {
    const arrived = (minutes: number) =>
      patient({ arrivedAt: new Date(NOW - minutes * 60_000).toISOString() })
    expect(isOverdue(arrived(15), NOW)).toBe(false) // ESI 3 target 30 + 10
    expect(isOverdue(arrived(41), NOW)).toBe(true)
    expect(
      isOverdue(
        patient({
          acuity: 4,
          status: 'in-room',
          arrivedAt: new Date(NOW - 120 * 60_000).toISOString(),
        }),
        NOW,
      ),
    ).toBe(false)
  })

  it('measures the clock from arrival while waiting and from the move after', () => {
    const waiting = patient({ arrivedAt: new Date(NOW - 42 * 60_000).toISOString() })
    expect(boardClockMinutes(waiting, NOW)).toBe(42)
    const inRoom = patient({
      status: 'in-room',
      arrivedAt: new Date(NOW - 60 * 60_000).toISOString(),
      lastMovedAt: new Date(NOW - 12 * 60_000).toISOString(),
    })
    expect(boardClockMinutes(inRoom, NOW)).toBe(12)
  })

  it('picks the most acute, longest-waiting unclaimed patient next', () => {
    const next = nextUp([
      patient({ name: 'Waiting ESI 3', acuity: 3 }),
      patient({ name: 'Triaged ESI 2', acuity: 2, status: 'triaged' }),
      patient({ name: 'In room ESI 1', acuity: 1, status: 'in-room' }),
    ])
    expect(next?.name).toBe('Triaged ESI 2')
  })
})
