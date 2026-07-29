'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { useLocale } from '@/components/LocaleProvider';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { isDark, toggle, theme } = useTheme();
  const { tr } = useLocale();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={isDark ? tr('themeLight') : tr('themeDark')}
      title={isDark ? tr('themeLight') : tr('themeDark')}
      className="theme-toggle gap-1.5 px-3"
      data-theme-active={theme}
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
      <span className="theme-toggle-label">{isDark ? tr('themeLightShort') : tr('themeDarkShort')}</span>
    </Button>
  );
}
