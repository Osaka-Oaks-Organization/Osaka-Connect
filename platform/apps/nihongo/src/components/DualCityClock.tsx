'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export const CITY_CLOCKS = [
  {
    id: 'austin',
    tz: 'America/Chicago',
    labelEn: 'Austin, TX',
    labelJa: 'オースティン（テキサス）',
    sprite: 'star' as const,
  },
  {
    id: 'fujinomiya',
    tz: 'Asia/Tokyo',
    labelEn: 'Fujinomiya, Shizuoka',
    labelJa: '富士宮市（静岡）',
    sprite: 'fuji' as const,
  },
] as const;

export function formatMilitary(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  return `${get('hour')}:${get('minute')}:${get('second')}`;
}

export function formatLocalDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

type DualCityClockProps = {
  locale?: 'en' | 'ja';
  className?: string;
  compact?: boolean;
};

export function DualCityClock({
  locale = 'en',
  className,
  compact = false,
}: DualCityClockProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className={cn('city-clocks', compact && 'city-clocks--compact', className)}
      role="group"
      aria-label={
        locale === 'ja'
          ? 'オースティンと富士宮の軍用時間'
          : 'Military time in Austin and Fujinomiya'
      }
    >
      {CITY_CLOCKS.map((city) => (
        <article key={city.id} className="city-clock">
          <div className="city-clock-label">
            <span className="city-clock-dot" aria-hidden />
            {locale === 'ja' ? city.labelJa : city.labelEn}
          </div>
          <p className="city-clock-time" suppressHydrationWarning>
            {now ? formatMilitary(now, city.tz) : '--:--:--'}
          </p>
          <p className="city-clock-date muted" suppressHydrationWarning>
            {now ? formatLocalDate(now, city.tz) : '----/--/--'} · 24h
          </p>
        </article>
      ))}
    </div>
  );
}
