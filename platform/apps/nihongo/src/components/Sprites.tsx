import { cn } from '@/lib/utils';

type SpriteProps = {
  className?: string;
  title?: string;
};

/** Soft star mascot — Austin vibe */
export function StarSprite({ className, title = 'Star buddy' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite', className)}
      viewBox="0 0 80 80"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <circle cx="40" cy="40" r="34" fill="var(--sprite-soft)" />
      <path
        d="M40 14l6.2 12.6 13.9 2-10 9.8 2.4 13.9L40 45.6 27.5 52.3l2.4-13.9-10-9.8 13.9-2L40 14z"
        fill="var(--sprite-accent)"
      />
      <circle cx="33" cy="36" r="2.4" fill="var(--ink)" />
      <circle cx="47" cy="36" r="2.4" fill="var(--ink)" />
      <path
        d="M33 46c2.4 3.2 11.6 3.2 14 0"
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Soft Fuji / mountain mascot — Fujinomiya */
export function FujiSprite({ className, title = 'Fuji buddy' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite', className)}
      viewBox="0 0 80 80"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <circle cx="40" cy="40" r="34" fill="var(--sprite-mint)" />
      <path
        d="M16 54 L40 22 L64 54 Z"
        fill="var(--sprite-fuji)"
      />
      <path
        d="M34 30 L40 22 L46 30 L42 32 L40 28 L38 32 Z"
        fill="var(--white)"
      />
      <circle cx="33" cy="44" r="2.2" fill="var(--ink)" />
      <circle cx="47" cy="44" r="2.2" fill="var(--ink)" />
      <path
        d="M34 52c2 2.6 10 2.6 12 0"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Sensei blob mascot */
export function SenseiSprite({ className, title = 'Sensei' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite', className)}
      viewBox="0 0 80 80"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <ellipse cx="40" cy="44" rx="28" ry="24" fill="var(--sprite-peach)" />
      <circle cx="40" cy="28" r="16" fill="var(--sprite-peach)" />
      <rect x="24" y="18" width="32" height="10" rx="5" fill="var(--ink)" />
      <circle cx="33" cy="30" r="2.4" fill="var(--ink)" />
      <circle cx="47" cy="30" r="2.4" fill="var(--ink)" />
      <path
        d="M34 36c2.2 2.8 9.8 2.8 12 0"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="22" cy="42" r="5" fill="var(--sprite-accent)" opacity="0.85" />
      <circle cx="58" cy="42" r="5" fill="var(--sprite-accent)" opacity="0.85" />
    </svg>
  );
}

/** Kana tile icon */
export function KanaIcon({ className, title = 'Kana' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite sprite-icon', className)}
      viewBox="0 0 48 48"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <rect width="48" height="48" rx="14" fill="var(--sprite-mint)" />
      <text
        x="24"
        y="31"
        textAnchor="middle"
        fontSize="18"
        fontWeight="800"
        fill="var(--ink)"
        fontFamily="var(--font-display)"
      >
        あ
      </text>
    </svg>
  );
}

/** Match / cards icon */
export function MatchIcon({ className, title = 'Match' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite sprite-icon', className)}
      viewBox="0 0 48 48"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <rect width="48" height="48" rx="14" fill="var(--sprite-soft)" />
      <rect x="8" y="12" width="14" height="20" rx="4" fill="var(--sprite-accent)" />
      <rect x="26" y="16" width="14" height="20" rx="4" fill="var(--sea)" />
    </svg>
  );
}

/** Curriculum scroll icon */
export function QuestIcon({ className, title = 'Quest' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite sprite-icon', className)}
      viewBox="0 0 48 48"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <rect width="48" height="48" rx="14" fill="var(--sprite-peach)" />
      <path
        d="M14 14h20v22H14z"
        fill="var(--white)"
        stroke="var(--ink)"
        strokeWidth="2"
      />
      <path d="M18 20h12M18 26h10M18 32h8" stroke="var(--sea)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Book / learn icon */
export function LearnIcon({ className, title = 'Learn' }: SpriteProps) {
  return (
    <svg
      className={cn('sprite sprite-icon', className)}
      viewBox="0 0 48 48"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <rect width="48" height="48" rx="14" fill="var(--mist)" />
      <path
        d="M10 14c6-3 12-3 14 0v22c-2-2.5-8-2.5-14 0V14zm28 0c-6-3-12-3-14 0v22c2-2.5 8-2.5 14 0V14z"
        fill="var(--sea)"
      />
    </svg>
  );
}
