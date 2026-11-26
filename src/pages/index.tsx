/**
 * Landing — the static front door at `/`.
 *
 * No DeepSpace providers mount here: no auth fetch and no records socket. It
 * renders as real HTML at build time via prerender.ts, so it must be
 * deterministic — no Date.now(), Math.random(), window, or matchMedia.
 */

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  FileText,
  Lock,
  Radio,
  Sparkles,
} from 'lucide-react'
import { BrandMark } from '../components/brand/BrandMark'
import { Seo } from '../components/Seo'
import { ACUITY_CONFIG, STATUS_CONFIG } from '../lib/triage'
import { seo } from '../seo'

const PREVIEW_LANES = [
  {
    status: 'waiting' as const,
    patients: [
      {
        name: 'Priya Nair',
        acuity: 2 as const,
        line: 'RLQ pain · nausea',
        wait: '26m',
        brief: false,
        viewer: false,
      },
      {
        name: 'Diego Santos',
        acuity: 4 as const,
        line: 'Ankle injury · cannot bear weight',
        wait: '63m',
        brief: false,
        viewer: false,
      },
    ],
  },
  {
    status: 'triaged' as const,
    patients: [
      {
        name: 'Elena Petrova',
        acuity: 2 as const,
        line: 'Dyspnea · SpO₂ 91%',
        wait: '24m',
        brief: true,
        viewer: false,
      },
    ],
  },
  {
    status: 'in-room' as const,
    patients: [
      {
        name: 'Maya Rodriguez',
        acuity: 1 as const,
        line: 'Chest pain · STEMI alert',
        wait: '11m',
        brief: false,
        viewer: true,
      },
      {
        name: 'Harold Whitfield',
        acuity: 1 as const,
        line: 'Left weakness · stroke alert',
        wait: '20m',
        brief: true,
        viewer: false,
      },
    ],
  },
]

export default function Landing() {
  return (
    <>
      <Seo {...seo} path="/" />
      <div data-testid="static-landing" className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
            <Link to="/" aria-label="TriageFlow home">
              <BrandMark />
            </Link>
            <nav className="ml-auto hidden items-center gap-5 md:flex">
              <a
                href="#product"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
              >
                Product
              </a>
              <a
                href="#flow"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
              >
                Flow
              </a>
              <a
                href="#stack"
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
              >
                Stack
              </a>
            </nav>
            <Link
              to="/home"
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 md:ml-0"
            >
              Open the board
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </header>

        <main>
          <section className="triage-grid border-b border-border">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                  <Radio className="size-3 text-primary" />
                  Emergency department operations
                </div>
                <h1 className="mt-5 text-balance text-[42px] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[56px]">
                  Every lane.
                  <br />
                  Every handoff. <span className="text-primary">Live.</span>
                </h1>
                <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                  TriageFlow puts the waiting room, treatment bays and next clinician on one
                  realtime board — with role-checked moves and an AI handoff brief attached to the
                  chart.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/home"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Open the board
                    <ArrowRight className="size-4" />
                  </Link>
                  <a
                    href="#product"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    See the workflow
                  </a>
                </div>
                <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-3 text-primary" />
                    Role-aware
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-3 text-primary" />
                    Realtime records
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-3 text-primary" />
                    AI handoff
                  </span>
                </div>
              </div>

              <div className="relative">
                <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[28px] bg-primary/[0.03] blur-2xl" />
                <BoardPreview />
              </div>
            </div>
          </section>

          <section id="product" className="border-b border-border">
            <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[0.68fr_1.32fr] lg:py-20">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary">
                  The board
                </p>
                <h2 className="mt-3 max-w-sm text-[32px] font-semibold leading-[1.06] tracking-[-0.03em]">
                  One board.
                  <br />
                  Four states.
                  <br />
                  No refresh button.
                </h2>
                <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                  The board is the product. Every card carries its acuity, wait clock, assigned
                  clinician and the people currently reviewing it.
                </p>
              </div>

              <div className="divide-y divide-border border-y border-border">
                <FeatureRow
                  index="01"
                  icon={<Radio className="size-4" />}
                  title="Moves land on every screen at once"
                  copy="Waiting, triaged, in room, discharged. A move is written once to the Records room and broadcast to every open screen — including the wait clocks."
                  aside={
                    <div className="flex flex-wrap gap-1">
                      {(['waiting', 'triaged', 'in-room', 'discharged'] as const).map((status) => (
                        <span
                          key={status}
                          className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.06em] ${STATUS_CONFIG[status].border} ${STATUS_CONFIG[status].bg} ${STATUS_CONFIG[status].text}`}
                        >
                          <span className={`size-1 rounded-full ${STATUS_CONFIG[status].dot}`} />
                          {STATUS_CONFIG[status].label}
                        </span>
                      ))}
                    </div>
                  }
                />
                <FeatureRow
                  index="02"
                  icon={<Lock className="size-4" />}
                  title="The role is the permission"
                  copy="Nurses register and prepare the chart. Physicians move the board. Observers read. The rule lives in a worker action, not in a hidden button."
                  aside={
                    <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                      <span className="rounded-sm border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-primary">
                        MD
                      </span>
                      move
                      <span className="text-muted-foreground/40">/</span>
                      <span className="rounded-sm border border-border bg-card px-1.5 py-0.5">RN</span>
                      intake
                      <span className="text-muted-foreground/40">/</span>
                      <span className="rounded-sm border border-border bg-card px-1.5 py-0.5">OBS</span>
                      read
                    </div>
                  }
                />
                <FeatureRow
                  index="03"
                  icon={<Eye className="size-4" />}
                  title="See who is looking at what"
                  copy="Presence shows the care team on shift and which patient each clinician is reviewing — before anyone walks over to ask."
                  aside={
                    <div className="flex items-center gap-1.5">
                      {['MC', 'JR', 'AK'].map((person) => (
                        <span
                          key={person}
                          className="grid size-6 place-items-center rounded-full border border-background bg-secondary font-mono text-[8px] text-secondary-foreground"
                        >
                          {person}
                        </span>
                      ))}
                      <span className="ml-1 inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.08em] text-info">
                        <Eye className="size-3" />
                        2 viewing
                      </span>
                    </div>
                  }
                />
                <FeatureRow
                  index="04"
                  icon={<Sparkles className="size-4" />}
                  title="A handoff brief, already written"
                  copy="One click sends the chief complaint, vitals and working note through Claude. The three-line brief lands on the patient for the whole team."
                  aside={
                    <div className="rounded-md border border-primary/20 bg-primary/[0.04] px-2 py-1.5">
                      <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-primary">
                        Handoff · ESI 2
                      </p>
                      <p className="mt-0.5 text-[9px] leading-snug text-muted-foreground">
                        Presentation → red flags → next steps
                      </p>
                    </div>
                  }
                />
              </div>
            </div>
          </section>

          <section id="flow" className="border-b border-border bg-shell/50">
            <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary">
                    The shift
                  </p>
                  <h2 className="mt-3 max-w-lg text-[32px] font-semibold leading-[1.06] tracking-[-0.03em]">
                    From the door to the disposition.
                  </h2>
                </div>
                <p className="max-w-xs text-[12px] leading-relaxed text-muted-foreground">
                  Four states, one audit trail. Every action is attributed to the clinician who
                  signed it.
                </p>
              </div>

              <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
                <FlowStep
                  index="01"
                  title="Register"
                  copy="Demographics, chief complaint, acuity and arrival vitals."
                  detail="RN · intake"
                />
                <FlowStep
                  index="02"
                  title="Triage"
                  copy="Assess, order, and hold for a monitored bay."
                  detail="MD · move"
                />
                <FlowStep
                  index="03"
                  title="Treat"
                  copy="Own the room, update the working note, request a brief."
                  detail="MD + RN · live"
                />
                <FlowStep
                  index="04"
                  title="Discharge"
                  copy="Close the chart; the activity trail records the disposition."
                  detail="MD · close"
                />
              </div>
            </div>
          </section>

          <section id="stack" className="border-b border-border">
            <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-2 lg:py-20">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary">
                  Under the hood
                </p>
                <h2 className="mt-3 max-w-md text-[32px] font-semibold leading-[1.06] tracking-[-0.03em]">
                  Built on four DeepSpace primitives.
                </h2>
                <p className="mt-4 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                  No custom auth server, no polling loop, no hand-rolled websocket gateway. The
                  board is a small app on a platform that already has the hard parts.
                </p>
                <div className="mt-6 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                  <FileText className="size-3.5 text-primary" />
                  Full writeup ships with the repo
                </div>
              </div>

              <div className="divide-y divide-border border-y border-border">
                <StackRow
                  label="Auth"
                  title="Sign-in and identity"
                  copy="Google or GitHub. The verified JWT is the identity on every write."
                />
                <StackRow
                  label="Records"
                  title="Realtime patient store"
                  copy="SQLite in a Durable Object, websocket broadcast to every screen."
                />
                <StackRow
                  label="Presence"
                  title="Who is on shift"
                  copy="Heartbeats for online status; a presence room for who is reviewing which patient."
                />
                <StackRow
                  label="Worker"
                  title="Server actions + Claude"
                  copy="Role checks, audit rows and AI briefs run in the worker, not the client."
                />
              </div>
            </div>
          </section>

          <section className="border-b border-border">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                  Ready for the next shift
                </p>
                <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.03em]">
                  Put the board on the wall.
                </h2>
                <p className="mt-2 max-w-md text-[12px] text-muted-foreground">
                  Sign in with Google or GitHub. New accounts join as nurses; a physician promotes
                  the team. Demo data is fictional.
                </p>
              </div>
              <Link
                to="/home"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Open TriageFlow
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </section>
        </main>

        <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8">
          <BrandMark compact />
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            A realtime ED board · Demo environment · No PHI
          </p>
        </footer>
      </div>
    </>
  )
}

function BoardPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="size-2 rounded-full bg-success live-dot" />
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            ED / North · live
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-1.5">
            {['MC', 'JR', 'AK'].map((person) => (
              <span
                key={person}
                className="grid size-6 place-items-center rounded-full border border-background bg-secondary font-mono text-[8px] text-secondary-foreground"
              >
                {person}
              </span>
            ))}
          </div>
          <span className="font-mono text-[10px] tabular-nums text-foreground">03:42</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border bg-primary/[0.04] px-4 py-2">
        <span className="inline-flex items-center gap-1 rounded-sm border border-primary/25 bg-primary/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-primary">
          <Sparkles className="size-2.5" />
          Next up
        </span>
        <span className="text-[10px] font-medium text-foreground">Priya Nair</span>
        <span className="font-mono text-[8px] uppercase text-warning">ESI 2</span>
        <span className="font-mono text-[8px] text-muted-foreground">RLQ pain · 26m wait</span>
      </div>

      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3">
        {PREVIEW_LANES.map((lane) => {
          const status = STATUS_CONFIG[lane.status]
          return (
            <div
              key={lane.status}
              className={`min-w-0 bg-background p-2 ${lane.status === 'in-room' ? 'hidden sm:block' : ''}`}
            >
              <div className="mb-2 flex items-center gap-1.5">
                <span className={`size-1 rounded-full ${status.dot}`} />
                <span className="font-mono text-[7px] uppercase tracking-[0.14em] text-muted-foreground">
                  {status.code} {status.label}
                </span>
                <span className={`ml-auto font-mono text-[8px] ${status.text}`}>
                  {lane.patients.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {lane.patients.map((patient) => {
                  const acuity = ACUITY_CONFIG[patient.acuity]
                  return (
                    <div
                      key={patient.name}
                      className="relative overflow-hidden rounded-md border border-border bg-card px-2 py-1.5 pl-2.5"
                    >
                      <span
                        className="absolute inset-y-1.5 left-0 w-[2px] rounded-r-full"
                        style={{ backgroundColor: acuity.color }}
                      />
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[9px] font-medium text-foreground">
                          {patient.name}
                        </span>
                        <span className="font-mono text-[7px] text-muted-foreground">
                          {patient.wait}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        <span className={`font-mono text-[7px] uppercase ${acuity.text}`}>
                          {acuity.label}
                        </span>
                        {patient.brief && (
                          <span className="inline-flex items-center gap-0.5 rounded-sm border border-primary/20 bg-primary/10 px-1 font-mono text-[6px] uppercase text-primary">
                            <Sparkles className="size-2" />
                            Brief
                          </span>
                        )}
                        {patient.viewer && (
                          <span className="ml-auto inline-flex items-center gap-0.5 font-mono text-[6px] text-info">
                            <Eye className="size-2" />1
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[8px] text-muted-foreground">{patient.line}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-2">
        <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
          4 lanes · 7 patients · 2 MD online
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.1em] text-success">
          <span className="size-1 rounded-full bg-success" />
          Synced
        </span>
      </div>
    </div>
  )
}

function FeatureRow({
  index,
  icon,
  title,
  copy,
  aside,
}: {
  index: string
  icon: ReactNode
  title: string
  copy: string
  aside: ReactNode
}) {
  return (
    <div className="grid gap-3 py-5 sm:grid-cols-[40px_1fr]">
      <div className="flex items-start gap-2 sm:flex-col sm:gap-1">
        <span className="font-mono text-[9px] text-muted-foreground/50">{index}</span>
        <span className="grid size-7 place-items-center rounded-md border border-border bg-card text-primary">
          {icon}
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-medium text-foreground">{title}</h3>
          {aside}
        </div>
        <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted-foreground">{copy}</p>
      </div>
    </div>
  )
}

function FlowStep({
  index,
  title,
  copy,
  detail,
}: {
  index: string
  title: string
  copy: string
  detail: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] text-muted-foreground/50">{index}</span>
        <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-primary">{detail}</span>
      </div>
      <h3 className="mt-3 text-[14px] font-medium text-foreground">{title}</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{copy}</p>
    </div>
  )
}

function StackRow({
  label,
  title,
  copy,
}: {
  label: string
  title: string
  copy: string
}) {
  return (
    <div className="grid gap-2 py-3.5 sm:grid-cols-[72px_1fr]">
      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary">{label}</span>
      <div>
        <p className="text-[12px] font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{copy}</p>
      </div>
    </div>
  )
}
