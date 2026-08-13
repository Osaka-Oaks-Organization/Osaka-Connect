'use client';

import { useEffect, useState } from 'react';
import { SECTION_TOKENS, type SectionKind } from '@/lib/section-tokens';

export type OnThisPageItem = { id: string; title: string; kind: SectionKind };

export function OnThisPage({ items }: { items: OnThisPageItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    if (!items.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-96px 0px -70% 0px', threshold: 0 }
    );
    items.forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items]);

  if (!items.length) return null;

  return (
    <nav
      className="sticky top-24 hidden lg:block border-l border-[var(--fog)] pl-4 space-y-1"
      aria-label="On this page"
    >
      {items.map((i) => {
        const t = SECTION_TOKENS[i.kind];
        const on = active === i.id;
        return (
          <a
            key={i.id}
            href={`#${i.id}`}
            className={`flex items-center gap-2 text-sm py-1 transition-colors ${
              on
                ? 'font-medium text-[var(--ink)]'
                : 'text-[var(--muted-foreground,#5a6d82)] hover:text-[var(--ink)]'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${on ? t.rail : 'bg-transparent'}`} />
            <span className={`font-mono ${t.hash} opacity-60`}>#</span>
            {i.title}
          </a>
        );
      })}
    </nav>
  );
}
