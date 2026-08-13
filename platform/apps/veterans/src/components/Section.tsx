'use client';

import React from 'react';
import { SECTION_TOKENS, type SectionKind } from '@/lib/section-tokens';

interface SectionProps {
  id: string;
  title: string;
  kind?: SectionKind;
  level?: 2 | 3;
  children: React.ReactNode;
}

export function Section({ id, title, kind = 'concept', level = 2, children }: SectionProps) {
  const t = SECTION_TOKENS[kind];
  const HeadingTag = (level === 2 ? 'h2' : 'h3') as 'h2' | 'h3';

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${id}`);
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      if (navigator.clipboard) {
        navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${id}`);
      }
    }
  };

  return (
    <section
      id={id}
      data-section
      className="scroll-mt-24 target:ring-2 target:rounded-lg target:ring-offset-4 group/sec relative py-6"
    >
      <span
        aria-hidden="true"
        className={`absolute -left-4 top-8 h-8 w-1 rounded-full ${t.rail} opacity-0 group-hover/sec:opacity-100 transition-opacity`}
      />
      <HeadingTag className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
        <a
          href={`#${id}`}
          aria-label={`Link to section ${title}`}
          className={`${t.hash} font-mono select-none opacity-40 hover:opacity-100 focus:opacity-100 transition-opacity`}
          onClick={handleAnchorClick}
        >
          #
        </a>
        {title}
      </HeadingTag>
      <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}
