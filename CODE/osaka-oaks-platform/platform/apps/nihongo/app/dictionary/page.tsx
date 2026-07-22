'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { Input } from '@/components/ui/input';
import { searchDictionary } from '@/lib/dictionary';

export default function DictionaryPage() {
  const { tr } = useLocale();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    try {
      return searchDictionary(q);
    } catch {
      return [];
    }
  }, [q]);

  return (
    <AppShell>
      <div className="page dictionary-page">
        <h1>{tr('navDictionary')}</h1>
        <p className="page-lead">{tr('cardDictDesc')}</p>
        <label className="sr-only" htmlFor="dict-q">
          {tr('searchPlaceholder')}
        </label>
        <Input
          id="dict-q"
          className="search-box mb-4 max-w-md"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tr('searchPlaceholder')}
          autoComplete="off"
          autoFocus
        />
        {results.length === 0 ? (
          <p className="muted">{tr('noResults')}</p>
        ) : (
          <ul className="dict-list">
            {results.map((w) => (
              <li key={w.id}>
                <div className="jp">{w.jp}</div>
                <div>
                  {tr('reading')}: {w.reading}
                </div>
                <div>
                  {tr('meaning')}: {w.en}
                </div>
                <div className="muted">
                  {w.exampleJp} — {w.exampleEn}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
