'use client';

import { useEffect, useState } from 'react';
import { DualCityClock } from '@/components/DualCityClock';
import { useLocale } from '@/components/LocaleProvider';

type CityWeather = {
  id: string;
  labelEn: string;
  labelJa: string;
  tempC: number;
  feelsC: number;
  humidity: number;
  code: number;
  localDate: string;
  localTime: string;
};

type WeatherPayload = {
  ok: boolean;
  cities?: CityWeather[];
  error?: string;
};

function weatherLabel(code: number, locale: 'en' | 'ja'): string {
  const map: Record<number, { en: string; ja: string }> = {
    0: { en: 'Clear', ja: '晴れ' },
    1: { en: 'Mainly clear', ja: 'ほぼ晴れ' },
    2: { en: 'Partly cloudy', ja: '一部曇り' },
    3: { en: 'Overcast', ja: '曇り' },
    45: { en: 'Fog', ja: '霧' },
    61: { en: 'Rain', ja: '雨' },
    63: { en: 'Rain', ja: '雨' },
    65: { en: 'Heavy rain', ja: '強い雨' },
    71: { en: 'Snow', ja: '雪' },
    80: { en: 'Showers', ja: 'にわか雨' },
    95: { en: 'Thunder', ja: '雷' },
  };
  const hit = map[code] ?? { en: 'Mixed', ja: '変化あり' };
  return locale === 'ja' ? hit.ja : hit.en;
}

export function WeatherStrip() {
  const { locale, tr } = useLocale();
  const [data, setData] = useState<CityWeather[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/weather');
        const json = (await res.json()) as WeatherPayload;
        if (cancelled) return;
        if (!json.ok || !json.cities) {
          setError(json.error ?? 'Weather unavailable');
          return;
        }
        setData(json.cities);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Weather failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="weather-strip" aria-label={tr('weatherTitle')}>
      <h2>{tr('weatherTitle')}</h2>
      <p className="muted" style={{ marginTop: '-0.35rem', marginBottom: '1rem' }}>
        {tr('clocksTitle')}
      </p>
      <DualCityClock locale={locale} />

      {!data && !error ? <p className="muted">{tr('loading')}</p> : null}
      {error ? <p className="muted">{error}</p> : null}
      {data ? (
        <div className="weather-grid" style={{ marginTop: '1.25rem' }}>
          {data.map((c) => (
            <article key={c.id} className="weather-card">
              <h3>{locale === 'ja' ? c.labelJa : c.labelEn}</h3>
              <p className="weather-temp">{Math.round(c.tempC)}°C</p>
              <p>{weatherLabel(c.code, locale)}</p>
              <p className="muted">
                {tr('feels')} {Math.round(c.feelsC)}°C · {tr('humidity')}{' '}
                {c.humidity}%
              </p>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
