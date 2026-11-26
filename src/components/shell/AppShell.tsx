import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuthProfileReady, useUsers, signOut } from 'deepspace'
import {
  Activity as ActivityIcon,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import { Avatar, AvatarFallback, AvatarImage, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui'
import { clinicalRole, formatClock, formatDateLong, initials, shiftLabel } from '@/lib/triage'
import { useNow, useOnline } from '@/lib/use-now'
import { cn } from '@/lib/utils'
import { nav } from '@/nav'

const ICONS: Record<string, typeof LayoutGrid> = {
  '/home': LayoutGrid,
  '/activity': ActivityIcon,
  '/team': Users,
}

const PAGE_TITLES: Record<string, string> = {
  '/home': 'Triage board',
  '/activity': 'Activity',
  '/team': 'Care team',
  '/settings': 'Account',
}

function pageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  return 'Triage board'
}

export function AppShell() {
  const { user } = useAuthProfileReady({ requireUser: true })
  const location = useLocation()
  const [mobileNav, setMobileNav] = useState(false)
  const now = useNow(30_000)
  const role = clinicalRole(user?.role)

  useEffect(() => {
    setMobileNav(false)
  }, [location.pathname])

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <aside
        data-testid="app-navigation"
        className="hidden w-[236px] shrink-0 flex-col border-r border-border bg-shell lg:flex"
      >
        <SidebarBody user={user} role={role} />
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileNav(false)}
          />
          <div className="relative flex w-[280px] flex-col border-r border-border bg-shell shadow-2xl">
            <button
              aria-label="Close navigation"
              onClick={() => setMobileNav(false)}
              className="absolute right-3 top-3 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <SidebarBody user={user} role={role} onNavigate={() => setMobileNav(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={pageTitle(location.pathname)}
          onOpenNav={() => setMobileNav(true)}
          shift={shiftLabel(now)}
        />
        <main className="min-h-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

interface SidebarBodyProps {
  user: ReturnType<typeof useAuthProfileReady>['user']
  role: ReturnType<typeof clinicalRole>
  onNavigate?: () => void
}

function SidebarBody({ user, role, onNavigate }: SidebarBodyProps) {
  const { pathname } = useLocation()
  const { users } = useUsers()
  const physicianCount = users.filter((row) => row.role === 'admin').length
  const nurseCount = users.filter((row) => row.role === 'member').length

  return (
    <>
      <div className="flex h-14 items-center border-b border-border px-4">
        <Link to="/home" onClick={onNavigate} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandMark />
        </Link>
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
          Department
        </p>
        <p className="mt-1 text-[13px] font-medium">Emergency · North</p>
        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
          12 bays · Level 1 trauma
        </p>
      </div>

      <div className="px-3 pt-3">
        {role.canRegister ? (
          <Link
            to="/home?new=1"
            onClick={onNavigate}
            className="group flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus className="size-4" />
            New patient
            <kbd className="ml-auto rounded border border-primary-foreground/20 px-1.5 py-px font-mono text-[9px] font-medium opacity-70">
              N
            </kbd>
          </Link>
        ) : (
          <div className="flex h-9 items-center gap-2 rounded-md border border-dashed border-border px-3 text-[12px] text-muted-foreground">
            <Plus className="size-4" />
            Registration is clinician-only
          </div>
        )}
      </div>

      <nav className="mt-5 flex flex-col gap-0.5 px-3" aria-label="Primary">
        {nav.map((item) => {
          const Icon = ICONS[item.path] ?? LayoutGrid
          const active = pathname === item.path || pathname.startsWith(`${item.path}/`)
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                active
                  ? 'bg-accent font-medium text-foreground'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              <Icon className={cn('size-4', active ? 'text-primary' : 'text-muted-foreground')} />
              {item.label}
              {active && <span className="ml-auto size-1.5 rounded-full bg-primary" />}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-border p-3">
        <div className="mb-3 rounded-lg border border-border bg-card/60 p-3">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
              Shift
            </p>
            <span className="size-1.5 rounded-full bg-success" />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-foreground">{shiftLabel(Date.now())}</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Coverage: {users.length === 0 ? '—' : `${physicianCount} MD · ${nurseCount} RN`}
          </p>
        </div>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  aria-label="Account menu"
                  className="flex w-full items-center gap-2.5 rounded-lg border border-transparent p-1.5 text-left transition-colors hover:border-border hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Avatar className="size-8 ring-1 ring-inset ring-border">
                    <AvatarImage src={user.imageUrl ?? undefined} referrerPolicy="no-referrer" />
                    <AvatarFallback className="text-[11px]">
                      {initials(user.name ?? user.email ?? '?')}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span
                      data-testid="nav-user-name"
                      className="block truncate text-[12px] font-medium text-foreground"
                    >
                      {user.name || user.email}
                    </span>
                    <span className="block truncate font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {role.label} · {role.short}
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                </button>
              }
            />
            <DropdownMenuContent align="end" side="top" className="w-60">
              <DropdownMenuLabel>
                <div className="truncate font-medium text-foreground">{user.name || 'Signed in'}</div>
                <div
                  data-testid="nav-user-email"
                  className="truncate text-xs font-normal text-muted-foreground"
                >
                  {user.email}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link to="/settings" />}>
                <Settings className="size-4" />
                Account settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => signOut()}>
                <LogOut className="size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </>
  )
}

function TopBar({
  title,
  shift,
  onOpenNav,
}: {
  title: string
  shift: string
  onOpenNav: () => void
}) {
  const now = useNow(1000)
  const online = useOnline()
  const date = new Date(now)

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-4 lg:px-6">
      <button
        className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        onClick={onOpenNav}
        aria-label="Open navigation"
      >
        <Menu className="size-4" />
      </button>

      <div className="flex min-w-0 items-baseline gap-2">
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground sm:inline">
          ED / North
        </span>
        <span className="hidden text-muted-foreground/40 sm:inline">/</span>
        <span className="truncate text-[13px] font-medium text-foreground">{title}</span>
      </div>

      <div className="ml-auto flex items-center gap-3 sm:gap-4">
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] sm:inline-flex',
            online
              ? 'border-success/25 bg-success/10 text-success'
              : 'border-destructive/25 bg-destructive/10 text-destructive',
          )}
        >
          <span className={cn('size-1.5 rounded-full', online ? 'bg-success live-dot' : 'bg-destructive')} />
          {online ? 'Live' : 'Offline'}
        </span>
        <span className="hidden font-mono text-[10px] text-muted-foreground md:inline">{shift}</span>
        <span className="font-mono text-[15px] font-medium tabular-nums tracking-tight text-foreground">
          {formatClock(date)}
        </span>
        <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground md:inline">
          {formatDateLong(date)}
        </span>
      </div>
    </header>
  )
}
