import { Link } from 'react-router-dom'
import { ArrowRightLeft, BedDouble, Check, FileText, Sparkles, Trash2, UserPlus, Users } from 'lucide-react'
import { usePresence } from 'deepspace'
import type { RoomUser } from 'deepspace'
import type { ActivityEntry } from '@/lib/triage'
import { clinicalRole, initials, relativeTime } from '@/lib/triage'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui'

interface BoardRailProps {
  activities: Array<{ recordId: string; data: ActivityEntry }>
  users: RoomUser[]
  peerCount: number
  inRoom: number
  capacity?: number
  now: number
}

export function BoardRail({
  activities,
  users,
  peerCount,
  inRoom,
  capacity = 12,
  now,
}: BoardRailProps) {
  const { isOnline } = usePresence()
  const sortedUsers = [...users].sort((a, b) => {
    const onlineDelta = Number(isOnline(b.id)) - Number(isOnline(a.id))
    if (onlineDelta !== 0) return onlineDelta
    const roleDelta = Number(b.role === 'admin') - Number(a.role === 'admin')
    return roleDelta || a.name.localeCompare(b.name)
  })

  return (
    <aside className="hidden w-[288px] shrink-0 flex-col gap-3 2xl:flex">
      <section className="rounded-lg border border-border bg-shell-panel/50">
        <header className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <Users className="size-3.5 text-muted-foreground" />
            <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
              On shift
            </h2>
          </div>
          <span className="font-mono text-[9px] text-muted-foreground">{peerCount + 1} on board</span>
        </header>
        <ul className="divide-y divide-border/60">
          {sortedUsers.slice(0, 6).map((user) => {
            const online = isOnline(user.id)
            const role = clinicalRole(user.role)
            return (
              <li key={user.id} className="flex items-center gap-2 px-3 py-2">
                <span className="relative">
                  <Avatar className="size-6">
                    <AvatarFallback className="bg-secondary text-[9px] text-secondary-foreground">
                      {initials(user.name || '?')}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={cn(
                      'absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-2 border-shell-panel',
                      online ? 'bg-success' : 'bg-muted-foreground/40',
                    )}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] text-foreground">{user.name}</span>
                  <span className="block font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
                    {role.label}
                  </span>
                </span>
                <span
                  className={cn(
                    'font-mono text-[8px] uppercase tracking-[0.08em]',
                    online ? 'text-success' : 'text-muted-foreground/50',
                  )}
                >
                  {online ? 'On' : 'Away'}
                </span>
              </li>
            )
          })}
          {sortedUsers.length === 0 && (
            <li className="px-3 py-3 font-mono text-[9px] text-muted-foreground">
              Waiting for the care team…
            </li>
          )}
        </ul>
        <div className="border-t border-border px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
            <span>Bays occupied</span>
            <span className="text-foreground">
              {String(inRoom).padStart(2, '0')} / {capacity}
            </span>
          </div>
          <div className="mt-1.5 flex gap-0.5">
            {Array.from({ length: capacity }).map((_, index) => (
              <span
                key={index}
                className={cn(
                  'h-1 flex-1 rounded-full',
                  index < inRoom ? 'bg-primary/70' : 'bg-border',
                )}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-border bg-shell-panel/50">
        <header className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
            Live activity
          </h2>
          <Link
            to="/activity"
            className="font-mono text-[9px] uppercase tracking-[0.1em] text-primary hover:underline"
          >
            All
          </Link>
        </header>
        <ol className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-1.5">
          {activities.slice(0, 7).map((entry) => (
            <li key={entry.recordId} className="flex gap-2 rounded-md px-1.5 py-1.5 hover:bg-card/50">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border border-border bg-card text-muted-foreground">
                <ActivityIcon action={entry.data.action} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] leading-snug text-muted-foreground">
                  <span className="font-medium text-foreground">{entry.data.actorName}</span>{' '}
                  {entry.data.summary.charAt(0).toLowerCase() + entry.data.summary.slice(1)}
                </p>
                <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-muted-foreground/50">
                  {relativeTime(entry.data.at, now)}
                </p>
              </div>
            </li>
          ))}
          {activities.length === 0 && (
            <li className="px-2 py-3 font-mono text-[9px] text-muted-foreground">
              Moves will appear here.
            </li>
          )}
        </ol>
      </section>
    </aside>
  )
}

function ActivityIcon({ action }: { action: ActivityEntry['action'] }) {
  const className = 'size-3'
  switch (action) {
    case 'registered':
      return <UserPlus className={className} />
    case 'moved':
      return <ArrowRightLeft className={className} />
    case 'assigned':
      return <BedDouble className={className} />
    case 'summarized':
      return <Sparkles className={cn(className, 'text-primary')} />
    case 'discharged':
      return <Check className={cn(className, 'text-success')} />
    case 'deleted':
      return <Trash2 className={className} />
    default:
      return <FileText className={className} />
  }
}
