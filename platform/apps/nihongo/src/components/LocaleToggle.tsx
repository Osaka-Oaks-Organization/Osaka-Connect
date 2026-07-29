'use client';

import { useLocale } from '@/components/LocaleProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Explicit EN ↔ 日本語 language switch */
export function LocaleToggle() {
  const { locale, setLocale, tr } = useLocale();

  return (
    <div
      className="locale-toggle"
      role="group"
      aria-label={tr('langToggle')}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn('locale-toggle-btn', locale === 'en' && 'is-active')}
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
      >
        EN
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn('locale-toggle-btn', locale === 'ja' && 'is-active')}
        aria-pressed={locale === 'ja'}
        onClick={() => setLocale('ja')}
      >
        日本語
      </Button>
    </div>
  );
}
