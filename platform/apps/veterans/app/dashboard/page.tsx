'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Me = {
  ok: boolean;
  person_id?: string;
  display_name?: string | null;
  verified_email?: string | null;
  assurance_level?: string;
  roles?: string[];
};

type VaStatus = {
  ok: boolean;
  keysConfigured?: number;
  keys?: Record<string, boolean>;
  baseUrl?: string;
  note?: string;
};

const SHORTCUTS = [
  {
    href: '/claims',
    title: 'Claims',
    body: 'Track compensation and pension claim status.',
  },
  {
    href: '/benefits',
    title: 'Benefits',
    body: 'Explore benefit areas tied to your person profile.',
  },
  {
    href: '/forms',
    title: 'VA Forms',
    body: 'Search official VA forms and start submissions.',
  },
  {
    href: '/facilities',
    title: 'Facilities',
    body: 'Find nearby VA health facilities and clinics.',
  },
  {
    href: '/service-history',
    title: 'Service history',
    body: 'Service History & Eligibility (OAuth when live).',
  },
  {
    href: '/profile',
    title: 'Profile',
    body: 'Contact preferences and notification settings.',
  },
] as const;

const VA_KEYS = [
  ['Veteran Confirmation', 'VA_API_KEY_VETERAN_CONFIRMATION', 'veteran-confirmation'],
  ['VA Forms', 'VA_API_KEY_VA_FORMS', 'va-forms'],
  ['VA Facilities', 'VA_API_KEY_VA_FACILITIES', 'va-facilities'],
  ['Address Validation', 'VA_API_KEY_ADDRESS_VALIDATION', 'address-validation'],
  ['Benefits Intake', 'VA_API_KEY_BENEFITS_INTAKE', 'benefits-intake'],
  ['Benefits Reference Data', 'VA_API_KEY_BENEFITS_REFERENCE_DATA', 'benefits-reference-data'],
] as const;

export default function DashboardPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [va, setVa] = useState<VaStatus | null>(null);
  const [confirmHint, setConfirmHint] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setReady(true));
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe({ ok: false }));
    fetch('/api/va/status')
      .then((r) => r.json())
      .then(setVa)
      .catch(() => setVa({ ok: false }));
    return () => cancelAnimationFrame(t);
  }, []);

  async function runConfirmationProbe() {
    setConfirmHint('Checking Confirmation API readiness…');
    try {
      const res = await fetch('/api/va/confirmation');
      const json = await res.json();
      setConfirmHint(JSON.stringify(json, null, 2));
    } catch (e) {
      setConfirmHint(`Error: ${e}`);
    }
  }

  const name = me?.display_name ?? me?.verified_email ?? 'Veteran';
  const keys = va?.keys ?? {};

  const hero = (
    <section
      className={cn(
        'portal-hero relative overflow-hidden rounded-none border-b border-slate-800 bg-slate-950 px-5 py-10 text-slate-50 md:rounded-xl md:border md:px-8 md:py-12',
        'transition-all duration-500 ease-out',
        ready ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      )}
      aria-label="Welcome"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(14,165,233,0.25),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(212,181,106,0.18),_transparent_50%)]"
        aria-hidden
      />
      <div className="relative max-w-3xl">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
          VeteransConnect
        </p>
        <h2
          className="text-3xl font-bold tracking-tight text-white md:text-4xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Welcome back, {name}
        </h2>
        <p className="mt-3 max-w-2xl text-base text-slate-300 md:text-lg">
          Your secure dashboard for claims, benefits, forms, and facilities. VA API keys stay
          server-side — never in this browser.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Badge className="bg-sky-700 text-white hover:bg-sky-700">
            {me?.assurance_level ?? 'IAL —'}
          </Badge>
          <code className="rounded bg-slate-900/80 px-2 py-1 text-xs text-slate-300">
            {me?.person_id ?? '…'}
          </code>
        </div>
      </div>
    </section>
  );

  return (
    <PortalShell
      title="Dashboard"
      hero={hero}
      actions={
        <Button asChild>
          <Link href="/claims">View claims</Link>
        </Button>
      }
    >
      {/* Status strip */}
      <section
        className={cn(
          'grid gap-3 sm:grid-cols-2 xl:grid-cols-4',
          'transition-all delay-100 duration-500',
          ready ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        )}
        aria-label="Status"
      >
        <StatCard
          title="Identity"
          value={me?.assurance_level ?? '—'}
          hint="Login.gov session floor"
        />
        <StatCard
          title="VA sandbox keys"
          value={String(va?.keysConfigured ?? 0)}
          hint={va?.baseUrl ?? 'Server-side only'}
        />
        <StatCard title="Roles" value={(me?.roles ?? ['user']).join(', ')} hint="App membership" />
        <Card className="border-slate-200 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-slate-600">Confirmation</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {keys['veteran-confirmation'] ? 'Ready' : 'Unset'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={runConfirmationProbe}
            >
              Probe API
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Service shortcuts — interactive cards */}
      <section aria-label="Services">
        <h2
          className="mb-3 text-lg font-bold text-slate-900"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Services
        </h2>
        <div
          className={cn(
            'grid gap-3 sm:grid-cols-2 lg:grid-cols-3',
            'transition-all delay-200 duration-500',
            ready ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          )}
        >
          {SHORTCUTS.map((s) => (
            <Link key={s.href} href={s.href} className="group block no-underline">
              <Card className="h-full border-slate-200 shadow-none transition-colors group-hover:border-sky-600 group-hover:bg-sky-50/40">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-900">{s.title}</CardTitle>
                  <CardDescription>{s.body}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Sandbox catalog */}
      <section aria-label="Sandbox catalog">
        <Card className="border-slate-200 shadow-none">
          <CardHeader>
            <CardTitle className="text-lg">VA Lighthouse sandbox</CardTitle>
            <CardDescription>
              Keys live in <code className="text-xs">.env.local</code> as{' '}
              <code className="text-xs">VA_API_KEY_*</code>. Never paste keys into the UI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2 pr-3 font-semibold">Service</th>
                    <th className="py-2 pr-3 font-semibold">Env var</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {VA_KEYS.map(([label, env, key]) => (
                    <tr key={env} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{label}</td>
                      <td className="py-2.5 pr-3">
                        <code className="text-xs text-slate-600">{env}</code>
                      </td>
                      <td className="py-2.5">
                        <Badge variant={keys[key] ? 'default' : 'outline'}>
                          {keys[key] ? 'Configured' : 'Missing'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      {confirmHint ? (
        <pre
          className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs text-slate-200"
          aria-live="polite"
        >
          {confirmHint}
        </pre>
      ) : null}
    </PortalShell>
  );
}

function StatCard({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-600">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="truncate text-2xl font-bold text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </CardContent>
    </Card>
  );
}
