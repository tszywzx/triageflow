import { useMemo } from 'react'
import {
  Check,
  Copy,
  Eye,
  Lock,
  Radio,
  ShieldCheck,
  Stethoscope,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react'
import { useAuth, usePresence, useQuery, useUsers } from 'deepspace'
import type { RoomUser } from 'deepspace'
import {
  CLINICAL_ROLE_CONFIG,
  clinicalRole,
  initials,
  type Patient,
} from '@/lib/triage'
import { cn } from '@/lib/utils'
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useToast,
} from '@/components/ui'

const ROLE_OPTIONS: Array<'admin' | 'member' | 'viewer'> = ['admin', 'member', 'viewer']

export default function TeamPage() {
  const { success, error } = useToast()
  const { userId } = useAuth()
  const { users, usersLoaded, setRole } = useUsers()
  const { isOnline } = usePresence()
  const { records: patients } = useQuery<Patient>('patients', { orderBy: 'arrivedAt' })

  const me = users.find((user) => user.id === userId)
  const canManage = me?.role === 'admin'

  const assignedCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const patient of patients) {
      if (patient.data.assignedTo) {
        counts.set(patient.data.assignedTo, (counts.get(patient.data.assignedTo) ?? 0) + 1)
      }
    }
    return counts
  }, [patients])

  const onlineCount = users.filter((user) => isOnline(user.id)).length
  const physicianCount = users.filter((user) => user.role === 'admin').length

  async function copyInvite() {
    const url = `${window.location.origin}/home`
    try {
      await navigator.clipboard.writeText(url)
      success('Invite link copied', 'Teammates sign in and appear here as nurses.')
    } catch {
      error('Could not copy the link', url)
    }
  }

  function changeRole(user: RoomUser, role: string) {
    if (!canManage || user.id === userId) return
    setRole(user.id, role)
    success(
      'Role update sent',
      `${user.name || user.email || 'Teammate'} is now ${clinicalRole(role).label.toLowerCase()}.`,
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success live-dot" />
              {onlineCount} online · {users.length} in the room
            </div>
            <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-foreground">
              Care team
            </h1>
            <p className="mt-1 max-w-lg text-[12px] text-muted-foreground">
              Roles decide who can move patients. New sign-ins join as nurses; a physician can
              promote them from here.
            </p>
          </div>
          <Button variant="secondary" size="sm" className="h-9" onClick={copyInvite}>
            <Copy className="size-4" />
            Copy invite link
          </Button>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
          <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-shell-panel/40">
            <header className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <Users className="size-3.5 text-muted-foreground" />
                <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                  Roster
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[9px] text-muted-foreground">{physicianCount} MD</span>
                <span className="size-1 rounded-full bg-border" />
                <span className="font-mono text-[9px] text-muted-foreground">
                  {users.length - physicianCount} RN / OBS
                </span>
              </div>
            </header>

            {!usersLoaded ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-md bg-card/60" />
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {users.map((user) => {
                  const role = clinicalRole(user.role)
                  const online = isOnline(user.id)
                  const isMe = user.id === userId
                  const assigned = assignedCounts.get(user.id) ?? 0
                  return (
                    <li
                      key={user.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-card/40"
                    >
                      <span className="relative">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-secondary text-[10px] text-secondary-foreground">
                            {initials(user.name || user.email || '?')}
                          </AvatarFallback>
                        </Avatar>
                        <span
                          className={cn(
                            'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-shell-panel',
                            online ? 'bg-success' : 'bg-muted-foreground/40',
                          )}
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[12px] font-medium text-foreground">
                            {user.name || user.email || 'Unnamed clinician'}
                          </p>
                          {isMe && (
                            <Badge variant="outline" size="sm" className="border-primary/30 text-primary">
                              You
                            </Badge>
                          )}
                          {user.role === 'admin' && (
                            <ShieldCheck className="size-3 text-primary" aria-label="Physician" />
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                          {role.label} · {role.short} · {online ? 'on shift' : 'away'}
                          {assigned > 0 ? ` · ${assigned} patient${assigned === 1 ? '' : 's'}` : ''}
                        </p>
                      </div>

                      <div className="w-[128px] shrink-0">
                        {canManage && !isMe ? (
                          <Select value={user.role} onValueChange={(value) => changeRole(user, value)}>
                            <SelectTrigger className="h-8 text-[11px]" aria-label={`Role for ${user.name}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ROLE_OPTIONS.map((value) => (
                                <SelectItem key={value} value={value}>
                                  {CLINICAL_ROLE_CONFIG[value].label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span
                            className={cn(
                              'inline-flex h-7 w-full items-center gap-1 rounded-md border px-2 font-mono text-[9px] uppercase tracking-[0.08em]',
                              user.role === 'admin'
                                ? 'border-primary/25 bg-primary/10 text-primary'
                                : 'border-border bg-card/40 text-muted-foreground',
                            )}
                          >
                            {user.role === 'admin' ? (
                              <Stethoscope className="size-3" />
                            ) : user.role === 'member' ? (
                              <UserPlus className="size-3" />
                            ) : (
                              <Eye className="size-3" />
                            )}
                            {role.label}
                          </span>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <aside className="space-y-3">
            <section className="rounded-lg border border-border bg-shell-panel/40 p-4">
              <div className="flex items-center gap-1.5">
                <UserCog className="size-3.5 text-primary" />
                <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                  Role model
                </h2>
              </div>
              <ul className="mt-3 space-y-3">
                <RoleRow
                  title="Physician"
                  copy="Move patients, discharge, assign bays and physicians."
                  can
                />
                <RoleRow
                  title="Nurse"
                  copy="Register patients, record intake and request a handoff brief."
                  can={false}
                  note="Cannot move the board"
                />
                <RoleRow
                  title="Observer"
                  copy="Read the live board and the activity trail."
                  can={false}
                  note="Read-only"
                />
              </ul>
              <p className="mt-4 border-t border-border pt-3 text-[10px] leading-relaxed text-muted-foreground">
                The role is enforced in the worker action, not the UI. A nurse cannot move a patient
                by opening the socket directly.
              </p>
            </section>

            <section className="rounded-lg border border-border bg-shell-panel/40 p-4">
              <div className="flex items-center gap-1.5">
                <Radio className="size-3.5 text-primary" />
                <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                  Invite
                </h2>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                Send the board link. A teammate signs in with Google or GitHub and appears here as a
                nurse.
              </p>
              <Button variant="secondary" size="sm" className="mt-3 h-8 w-full" onClick={copyInvite}>
                <Copy className="size-3.5" />
                Copy board URL
              </Button>
              <p className="mt-3 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground/50">
                <Lock className="size-3" />
                Demo · no real PHI
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

function RoleRow({
  title,
  copy,
  can,
  note,
}: {
  title: string
  copy: string
  can: boolean
  note?: string
}) {
  return (
    <li className="flex gap-2.5">
      <span
        className={cn(
          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border',
          can
            ? 'border-primary/30 bg-primary/10 text-primary'
            : 'border-border bg-card text-muted-foreground',
        )}
      >
        {can ? <Check className="size-3" /> : <Lock className="size-3" />}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{copy}</p>
        {note && (
          <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-warning/70">
            {note}
          </p>
        )}
      </div>
    </li>
  )
}
