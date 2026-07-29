import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CITIES = [
  {
    id: 'austin',
    labelEn: 'Austin, TX',
    labelJa: 'オースティン（テキサス）',
    lat: 30.2672,
    lon: -97.7431,
    tz: 'America/Chicago',
  },
  {
    id: 'fujinomiya',
    labelEn: 'Fujinomiya, Shizuoka',
    labelJa: '富士宮市（静岡）',
    lat: 35.2226,
    lon: 138.6215,
    tz: 'Asia/Tokyo',
  },
] as const;

type OpenMeteo = {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
  };
};

function formatLocal(tz: string): { localDate: string; localTime: string } {
  const now = new Date();
  const localDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).format(now);
  return { localDate, localTime };
}

export async function GET() {
  try {
    const cities = await Promise.all(
      CITIES.map(async (c) => {
        const url = new URL('https://api.open-meteo.com/v1/forecast');
        url.searchParams.set('latitude', String(c.lat));
        url.searchParams.set('longitude', String(c.lon));
        url.searchParams.set(
          'current',
          'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code',
        );
        url.searchParams.set('timezone', c.tz);

        const res = await fetch(url.toString(), { next: { revalidate: 600 } });
        if (!res.ok) {
          throw new Error(`Open-Meteo ${c.id}: ${res.status}`);
        }
        const json = (await res.json()) as OpenMeteo;
        const cur = json.current ?? {};
        const { localDate, localTime } = formatLocal(c.tz);

        return {
          id: c.id,
          labelEn: c.labelEn,
          labelJa: c.labelJa,
          tempC: cur.temperature_2m ?? 0,
          feelsC: cur.apparent_temperature ?? 0,
          humidity: cur.relative_humidity_2m ?? 0,
          code: cur.weather_code ?? 0,
          localDate,
          localTime,
        };
      }),
    );

    return NextResponse.json({ ok: true, cities });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'Weather fetch failed',
      },
      { status: 502 },
    );
  }
}
