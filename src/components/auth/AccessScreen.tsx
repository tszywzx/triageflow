import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthOverlay } from 'deepspace'
import { ArrowUpRight, Lock, ShieldCheck } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import { Button } from '@/components/ui'

/**
 * Signed-out entry to the gated app. This is the only screen a visitor sees
 * before authentication; it explains the role model without exposing records.
 */
export function AccessScreen() {
  const [showAuth, setShowAuth] = useState(false)

  return (
    <div data-testid="access-screen" className="triage-grid min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col px-6 py-8 sm:px-10 lg:px-12 lg:py-12">
          <div className="flex items-center justify-between">
            <BrandMark />
            <Link
              to="/"
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
            >
              Overview
              <ArrowUpRight className="size-3" />
            </Link>
          </div>

          <div className="my-auto max-w-md py-16">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              <Lock className="size-3 text-primary" />
              Secure clinical access
            </div>
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
              The board starts
              <br />
              behind the badge.
            </h1>
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
              TriageFlow keeps the waiting room, treatment bays and handoff notes on one live
              board. Sign in to see your department&apos;s queue and the care team on shift.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                data-testid="nav-sign-in-button"
                size="lg"
                className="h-11 rounded-lg px-5 font-semibold"
                onClick={() => setShowAuth(true)}
              >
                Sign in to the board
                <ArrowUpRight className="size-4" />
              </Button>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Google or GitHub
              </span>
            </div>

            <div className="mt-8 flex items-start gap-2.5 border-t border-border pt-5 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <p>
                New sign-ins join as <span className="text-foreground">nurses</span>. A physician
                can promote a colleague from the care-team page. This is a demo environment — do
                not enter real patient data.
              </p>
            </div>
          </div>

          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground/60">
            TriageFlow · Emergency operations
          </p>
        </div>

        <div className="hidden border-l border-border bg-shell/60 p-8 lg:flex lg:items-center lg:p-12">
          <div className="w-full">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                Preview · board / north
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-success">
                <span className="size-1.5 rounded-full bg-success live-dot" />
                Live
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-background shadow-[0_24px_80px_-40px_rgba(0,0,0,0.9)]">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground">03 / 04 lanes</span>
                  <span className="size-1 rounded-full bg-border" />
                  <span className="font-mono text-[10px] text-muted-foreground">2 MD online</span>
                </div>
                <div className="flex -space-x-1.5">
                  {['MC', 'JR', 'AK'].map((initials) => (
                    <span
                      key={initials}
                      className="grid size-6 place-items-center rounded-full border border-background bg-secondary font-mono text-[8px] text-foreground"
                    >
                      {initials}
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-px bg-border">
                <PreviewLane
                  code="01"
                  label="Waiting"
                  count="02"
                  color="#f5b74a"
                  cards={[
                    { name: 'Priya Nair', acuity: 'ESI 2', complaint: 'RLQ pain, nausea', wait: '26m', dot: '#ff9f5a' },
                    { name: 'Diego Santos', acuity: 'ESI 4', complaint: 'Ankle injury', wait: '63m', dot: '#6fc3df' },
                  ]}
                />
                <PreviewLane
                  code="02"
                  label="Triaged"
                  count="01"
                  color="#6aa9ff"
                  cards={[
                    { name: 'Elena Petrova', acuity: 'ESI 2', complaint: 'Dyspnea, SpO₂ 91%', wait: '24m', dot: '#ff9f5a' },
                  ]}
                />
                <PreviewLane
                  code="03"
                  label="In room"
                  count="02"
                  color="#57d6a1"
                  cards={[
                    { name: 'Maya Rodriguez', acuity: 'ESI 1', complaint: 'Chest pain, STEMI', wait: '11m', dot: '#ff6b6b' },
                    { name: 'Harold Whitfield', acuity: 'ESI 1', complaint: 'Stroke alert', wait: '20m', dot: '#ff6b6b' },
                  ]}
                />
              </div>
            </div>
            <p className="mt-4 text-center font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground/60">
              Illustrative preview · not live patient data
            </p>
          </div>
        </div>
      </div>

      {showAuth && (
        <AuthOverlay
          onClose={() => setShowAuth(false)}
          title="Sign in to TriageFlow"
          description="Your verified identity signs every board move."
          logo={<BrandMark compact />}
        />
      )}
    </div>
  )
}

function PreviewLane({
  code,
  label,
  count,
  color,
  cards,
}: {
  code: string
  label: string
  count: string
  color: string
  cards: Array<{ name: string; acuity: string; complaint: string; wait: string; dot: string }>
}) {
  return (
    <div className="min-w-0 bg-background/90 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
          {code} {label}
        </span>
        <span className="font-mono text-[9px]" style={{ color }}>
          {count}
        </span>
      </div>
      <div className="space-y-1.5">
        {cards.map((card) => (
          <div key={card.name} className="rounded-md border border-border bg-card p-2">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-medium text-foreground">{card.name}</span>
              <span className="font-mono text-[7px] text-muted-foreground">{card.wait}</span>
            </div>
            <div className="mt-1 flex items-center gap-1">
              <span className="size-1 rounded-full" style={{ background: card.dot }} />
              <span className="font-mono text-[7px] uppercase tracking-wide text-muted-foreground">
                {card.acuity}
              </span>
            </div>
            <p className="mt-1 truncate text-[9px] text-muted-foreground">{card.complaint}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
