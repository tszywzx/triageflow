import { useAuth, useAuthProfileReady, useUsers, signOut } from 'deepspace'
import { KeyRound, LogOut, ShieldCheck, TriangleAlert } from 'lucide-react'
import { clinicalRole, initials } from '@/lib/triage'
import { Avatar, AvatarFallback, Button } from '@/components/ui'

export default function SettingsPage() {
  const { user } = useAuthProfileReady({ requireUser: true })
  const { userId } = useAuth()
  const { users } = useUsers()
  const me = users.find((row) => row.id === userId)
  const role = clinicalRole(me?.role ?? user?.role)

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
          <KeyRound className="size-3.5" />
          Account
        </div>
        <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-foreground">
          Your access
        </h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          The identity and role attached to every board move and handoff brief you sign.
        </p>

        <section className="mt-6 overflow-hidden rounded-lg border border-border bg-shell-panel/40">
          <header className="border-b border-border px-5 py-3">
            <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
              Signed in as
            </h2>
          </header>
          <div className="flex flex-wrap items-center gap-4 px-5 py-5">
            <Avatar className="size-12 ring-1 ring-inset ring-border">
              <AvatarFallback className="bg-secondary text-sm text-secondary-foreground">
                {initials(user?.name || user?.email || '?')}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-foreground">
                {user?.name || 'Clinician'}
              </p>
              <p className="truncate text-[12px] text-muted-foreground">{user?.email}</p>
              <p className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground/50">
                {userId}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-primary">
              <ShieldCheck className="size-3.5" />
              {role.label} · {role.short}
            </span>
          </div>
          <div className="border-t border-border px-5 py-3">
            <p className="text-[11px] leading-relaxed text-muted-foreground">{role.description}</p>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-shell-panel/40 p-5">
            <h2 className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
              How your role is enforced
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              Every patient write is a server action. It verifies your signed JWT, reads your role
              from the care-team roster, and refuses the write before touching a record. The UI
              disables controls for the same reason, not as the security boundary.
            </p>
          </div>
          <div className="rounded-lg border border-warning/25 bg-warning/[0.04] p-5">
            <div className="flex items-center gap-1.5 text-warning">
              <TriangleAlert className="size-3.5" />
              <h2 className="font-mono text-[9px] uppercase tracking-[0.18em]">Demo environment</h2>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              This deployment is a prototype. Use fictional patients only; do not enter real
              protected health information. Data is stored in the app&apos;s DeepSpace scope.
            </p>
          </div>
        </section>

        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-border bg-shell-panel/40 px-5 py-4">
          <div>
            <p className="text-[12px] font-medium text-foreground">End this session</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              You will return to the public overview.
            </p>
          </div>
          <Button variant="secondary" onClick={() => signOut()}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )
}
