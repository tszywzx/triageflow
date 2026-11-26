import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  compact?: boolean
}

/**
 * TriageFlow mark: a split clinical cross on a dark tile. The gap in the
 * middle keeps it from reading as a generic "plus sign" icon.
 */
export function BrandMark({ className, compact = false }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-[9px] border border-primary/30 bg-primary/10"
      >
        <svg viewBox="0 0 32 32" className="size-5">
          <path
            d="M16 5.5v6.5M16 20v6.5M5.5 16H12M20 16h6.5"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            className="text-primary"
          />
          <circle cx="16" cy="16" r="2.4" className="fill-primary" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            Triage<span className="text-primary">Flow</span>
          </span>
          <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
            ED operations
          </span>
        </span>
      )}
    </div>
  )
}
