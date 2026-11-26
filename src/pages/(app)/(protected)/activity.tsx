import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowRightLeft,
  BedDouble,
  Check,
  ClipboardList,
  FileText,
  History,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { useQuery } from 'deepspace'
import {
  STATUS_CONFIG,
  formatDateLong,
  formatTimeOfDay,
  initials,
  isSameLocalDay,
  relativeTime,
  startOfLocalDay,
  type ActivityEntry,
  type PatientStatus,
} from '@/lib/triage'
import { cn } from '@/lib/utils'
import { useNow } from '@/lib/use-now'
import { Avatar, AvatarFallback, SearchInput } from '@/components/ui'

type FilterId = 'all' | 'moves' | 'intake' | 'briefs' | 'removed'

const FILTERS: Array<{ id: FilterId; label: string; actions?: ActivityEntry['action'][] }> = [
  { id: 'all', label: 'Everything' },
  { id: 'moves', label: 'Moves', actions: ['moved', 'discharged', 'assigned'] },
  { id: 'intake', label: 'Intake', actions: ['registered', 'updated'] },
  { id: 'briefs', label: 'AI briefs', actions: ['summarized'] },
  { id: 'removed', label: 'Removed', actions: ['deleted'] },
]

export default function ActivityPage() {
  const now = useNow(30_000)
  const [filter, setFilter] = useState<FilterId>('all')
  const [search, setSearch] = useState('')
  const { records, status } = useQuery<ActivityEntry>('activity', {
    orderBy: 'at',
    orderDir: 'desc',
    limit: 200,
  })

  const entries = useMemo(() => {
    const query = search.trim().toLowerCase()
    const selected = FILTERS.find((item) => item.id === filter)
    return records.filter((entry) => {
      if (filter !== 'all' && selected?.actions && !selected.actions.includes(entry.data.action)) {
        return false
      }
      if (!query) return true
      return [entry.data.patientName, entry.data.actorName, entry.data.summary]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [records, filter, search])

  const todayEntries = useMemo(
    () => records.filter((entry) => isSameLocalDay(entry.data.at, now)),
    [records, now],
  )
  const movesToday = todayEntries.filter((entry) =>
    ['moved', 'discharged', 'assigned'].includes(entry.data.action),
  ).length
  const registeredToday = todayEntries.filter((entry) => entry.data.action === 'registered').length
  const briefsToday = todayEntries.filter((entry) => entry.data.action === 'summarized').length

  const groups = useMemo(() => {
    const map = new Map<string, Array<{ recordId: string; data: ActivityEntry }>>()
    for (const entry of entries) {
      const key = dayKey(entry.data.at)
      const list = map.get(key) ?? []
      list.push(entry)
      map.set(key, list)
    }
    return [...map.entries()].map(([key, rows]) => ({
      key,
      label: dayLabel(rows[0].data.at, now),
      rows,
    }))
  }, [entries, now])

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success live-dot" />
              Append-only audit trail
            </div>
            <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-foreground">
              Activity
            </h1>
            <p className="mt-1 max-w-lg text-[12px] text-muted-foreground">
              Every registration, move and handoff brief, attributed to the clinician who made it.
            </p>
          </div>
          <div className="w-full sm:w-auto">
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={() => setSearch('')}
              placeholder="Patient, clinician or note…"
              aria-label="Search activity"
              className="h-9 w-full bg-card/40 text-[12px] sm:w-[240px]"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          {FILTERS.map((item) => {
            const count =
              item.id === 'all'
                ? records.length
                : records.filter((entry) => item.actions?.includes(entry.data.action)).length
            const active = filter === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors',
                  active
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                )}
              >
                {item.label}
                <span className={cn('tabular-nums', active ? 'text-primary/60' : 'text-muted-foreground/50')}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_248px]">
          <div className="min-w-0">
            {status === 'loading' ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="h-16 animate-pulse rounded-lg border border-border bg-card/40" />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-20 text-center">
                <History className="size-5 text-muted-foreground/50" />
                <p className="mt-3 text-sm font-medium text-foreground">No activity in this view</p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Moves on the board will appear here as they happen.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {groups.map((group) => (
                  <section key={group.key}>
                    <div className="mb-2 flex items-center gap-2">
                      <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                        {group.label}
                      </h2>
                      <span className="h-px flex-1 bg-border" />
                      <span className="font-mono text-[9px] text-muted-foreground/50">
                        {group.rows.length}
                      </span>
                    </div>
                    <ol className="overflow-hidden rounded-lg border border-border bg-shell-panel/40">
                      {group.rows.map((entry, index) => (
                        <ActivityRow
                          key={entry.recordId}
                          entry={entry}
                          now={now}
                          last={index === group.rows.length - 1}
                        />
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <section className="rounded-lg border border-border bg-shell-panel/40 p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                Today
              </p>
              <dl className="mt-3 space-y-2.5">
                <StatRow label="Board moves" value={movesToday} icon={<ArrowRightLeft className="size-3.5" />} />
                <StatRow label="Registrations" value={registeredToday} icon={<UserPlus className="size-3.5" />} />
                <StatRow label="Handoff briefs" value={briefsToday} icon={<Sparkles className="size-3.5" />} />
              </dl>
            </section>

            <section className="rounded-lg border border-border bg-shell-panel/40 p-4">
              <div className="flex items-center gap-1.5">
                <ClipboardList className="size-3.5 text-primary" />
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                  How this is written
                </p>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                Clients cannot create or edit an activity row. Each entry is written by a server
                action after it verifies the caller&apos;s role, in the same round-trip as the
                patient update.
              </p>
              <div className="mt-3 flex items-center gap-1.5 border-t border-border pt-2.5 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/60">
                <span className="size-1.5 rounded-full bg-primary" />
                Server-authoritative
              </div>
            </section>

            <p className="px-1 font-mono text-[8px] uppercase leading-relaxed tracking-[0.1em] text-muted-foreground/40">
              Demo environment. Fictional patients only. Not for real PHI.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}

function ActivityRow({
  entry,
  now,
  last,
}: {
  entry: { recordId: string; data: ActivityEntry }
  now: number
  last: boolean
}) {
  const data = entry.data
  const from = isStatus(data.fromStatus) ? STATUS_CONFIG[data.fromStatus] : null
  const to = isStatus(data.toStatus) ? STATUS_CONFIG[data.toStatus] : null

  return (
    <li className={cn('flex gap-3 px-3 py-3', !last && 'border-b border-border/60')}>
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-border bg-card text-muted-foreground">
        <ActionIcon action={data.action} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[12px] font-medium text-foreground">{data.actorName}</span>
          <span className="text-[11px] text-muted-foreground">{data.summary}</span>
          <span className="rounded-sm border border-border bg-background/60 px-1.5 py-px font-mono text-[8px] uppercase tracking-[0.08em] text-muted-foreground">
            {data.patientName}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {from && to && data.action !== 'summarized' && data.action !== 'updated' && (
            <span className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.08em]">
              <span className={from.text}>{from.label}</span>
              <span className="text-muted-foreground/40">→</span>
              <span className={to.text}>{to.label}</span>
            </span>
          )}
          <span className="font-mono text-[8px] uppercase tracking-[0.08em] text-muted-foreground/50">
            {relativeTime(data.at, now)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Avatar className="size-6">
          <AvatarFallback className="bg-secondary text-[8px] text-secondary-foreground">
            {initials(data.actorName)}
          </AvatarFallback>
        </Avatar>
        <span className="font-mono text-[9px] tabular-nums text-muted-foreground/60">
          {formatTimeOfDay(data.at)}
        </span>
      </div>
    </li>
  )
}

function StatRow({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground">{icon}</span>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="ml-auto font-mono text-[15px] tabular-nums text-foreground">
        {String(value).padStart(2, '0')}
      </dd>
    </div>
  )
}

function ActionIcon({ action }: { action: ActivityEntry['action'] }) {
  switch (action) {
    case 'registered':
      return <UserPlus className="size-3.5" />
    case 'moved':
      return <ArrowRightLeft className="size-3.5" />
    case 'assigned':
      return <BedDouble className="size-3.5" />
    case 'summarized':
      return <Sparkles className="size-3.5 text-primary" />
    case 'discharged':
      return <Check className="size-3.5 text-success" />
    case 'deleted':
      return <Trash2 className="size-3.5" />
    default:
      return <FileText className="size-3.5" />
  }
}

function isStatus(value: string | undefined): value is PatientStatus {
  return value === 'waiting' || value === 'triaged' || value === 'in-room' || value === 'discharged'
}

function dayKey(iso: string): string {
  const date = new Date(iso)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function dayLabel(iso: string, now: number): string {
  if (isSameLocalDay(iso, now)) return 'Today'
  if (isSameLocalDay(iso, startOfLocalDay(now) - 1)) return 'Yesterday'
  return formatDateLong(new Date(iso))
}
