export const SECTION_TOKENS = {
  concept: {
    hash: 'text-sky-500',
    rail: 'bg-sky-500',
    ring: 'ring-sky-500/30',
  },
  howto: {
    hash: 'text-emerald-500',
    rail: 'bg-emerald-500',
    ring: 'ring-emerald-500/30',
  },
  warning: {
    hash: 'text-amber-500',
    rail: 'bg-amber-500',
    ring: 'ring-amber-500/30',
  },
  api: {
    hash: 'text-violet-500',
    rail: 'bg-violet-500',
    ring: 'ring-violet-500/30',
  },
  security: {
    hash: 'text-rose-500',
    rail: 'bg-rose-500',
    ring: 'ring-rose-500/30',
  },
} as const;

export type SectionKind = keyof typeof SECTION_TOKENS;
