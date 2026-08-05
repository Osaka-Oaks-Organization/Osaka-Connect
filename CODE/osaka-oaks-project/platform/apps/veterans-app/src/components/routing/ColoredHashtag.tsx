import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export type HashtagTone = 'cyber' | 'consulting' | 'global' | 'compliance' | 'portal' | 'gold'

const TONE_CLASS: Record<HashtagTone, string> = {
  cyber: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  consulting: 'bg-violet-500/15 text-violet-300 border-violet-400/40',
  global: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  compliance: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
  portal: 'bg-osaka-gold/15 text-osaka-gold border-osaka-gold/40',
  gold: 'bg-osaka-gold/20 text-osaka-gold border-osaka-gold/50',
}

type ColoredHashtagProps = {
  label: string
  to: string
  tone?: HashtagTone
  className?: string
}

/** System link chip: navigates via React Router (path + optional #fragment). */
export function ColoredHashtag({
  label,
  to,
  tone = 'gold',
  className,
}: ColoredHashtagProps) {
  const text = label.startsWith('#') ? label : `#${label}`
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] transition hover:brightness-110',
        TONE_CLASS[tone],
        className,
      )}
    >
      {text}
    </Link>
  )
}
