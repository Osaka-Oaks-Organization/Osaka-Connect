'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/LocaleProvider';

const QUICK = [
  { href: '/sensei', labelEn: 'AI Sensei', labelJa: 'AI 先生' },
  { href: '/dictionary', labelEn: 'Dictionary', labelJa: '辞書' },
  { href: '/games', labelEn: 'Games', labelJa: 'ゲーム' },
  { href: '/learn', labelEn: 'Learn', labelJa: '学習' },
  { href: '/word', labelEn: 'Word of the day', labelJa: '今日の一言' },
  { href: '/curriculum', labelEn: 'Curriculum', labelJa: 'カリキュラム' },
];

export function FloatingSensei() {
  const { locale, tr } = useLocale();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const first = panelRef.current?.querySelector('a');
    first?.focus();
  }, [open]);

  return (
    <div className={`float-sensei ${open ? 'open' : ''}`}>
      {open ? (
        <div
          className="float-panel"
          ref={panelRef}
          role="dialog"
          aria-label={tr('floatingTitle')}
        >
          <div className="float-panel-head">
            <strong>{tr('floatingTitle')}</strong>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              {tr('close')}
            </button>
          </div>
          <ul>
            {QUICK.map((q) => (
              <li key={q.href}>
                <Link href={q.href} onClick={() => setOpen(false)}>
                  {locale === 'ja' ? q.labelJa : q.labelEn}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button
        type="button"
        className="float-btn"
        aria-expanded={open}
        aria-label={tr('floatingHint')}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="float-glyph" aria-hidden>
          先
        </span>
      </button>
    </div>
  );
}
