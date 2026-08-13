import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, Bell, CheckCircle2, Clock3, FileStack } from 'lucide-react';

type Me = {
  ok?: boolean;
  display_name?: string | null;
  verified_email?: string | null;
  assurance_level?: string;
  plane?: string;
  roles?: string[];
};

const STATS = [
  { label: 'Open claims', value: '2', icon: FileStack, hint: 'Awaiting VA action' },
  { label: 'Benefits', value: '4', icon: CheckCircle2, hint: 'Active enrollments' },
  { label: 'Alerts', value: '1', icon: Bell, hint: 'Needs attention' },
  { label: 'Avg. response', value: '3d', icon: Clock3, hint: 'Last 30 days' },
];

export function DashboardPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        if (!cancelled) setMe(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const status = useMemo(() => {
    if (loading) return 'Checking session…';
    if (me?.ok) return `Signed in · ${me.assurance_level || 'IAL'} · ${me.plane || 'citizen'}`;
    return 'Not signed in — use Veteran or Okta login';
  }, [loading, me]);

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Your dashboard</h2>
          <p className="mt-1 text-sm text-muted-foreground">{status}</p>
        </div>
        <Badge variant={me?.ok ? 'accent' : 'outline'}>
          <Activity className="mr-1 h-3 w-3" />
          {me?.ok ? 'Live session' : 'Guest'}
        </Badge>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Status overview">
        {STATS.map(({ label, value, icon: Icon, hint }, i) => (
          <Card
            key={label}
            className="animate-fade-up border-border/80 bg-white/90"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-amber-600" aria-hidden />
            </CardHeader>
            <CardContent>
              <p className="font-display text-3xl font-bold">{value}</p>
              <CardDescription className="mt-1">{hint}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]" aria-label="Next actions">
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Next actions</CardTitle>
            <CardDescription>Pick up where you left off</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                t: 'Upload supporting document for claim #VC-1042',
                cta: 'Open claims',
                href: '/claims',
              },
              { t: 'Confirm preferred VA facility', cta: 'Facilities', href: '/facilities' },
              { t: 'Review disability compensation status', cta: 'Benefits', href: '/benefits' },
            ].map((row) => (
              <div
                key={row.t}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/40 px-3 py-3"
              >
                <p className="text-sm font-medium text-foreground">{row.t}</p>
                <Button asChild size="sm" variant="outline">
                  <a href={row.href}>{row.cta}</a>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-[#0f1c2e] text-slate-100">
          <CardHeader>
            <CardTitle className="text-white">Identity & access</CardTitle>
            <CardDescription className="text-slate-400">
              Auth is handled by the Next.js BFF on :3003
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-300">
              {me?.ok
                ? `Hello ${me.display_name || me.verified_email}. Roles: ${(me.roles || ['user']).join(', ')}.`
                : 'Sign in to sync claims and profile from the platform APIs.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="accent" size="sm">
                <a href={`${apiBase}/api/auth/login-gov`}>Login.gov</a>
              </Button>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                <a href={`${apiBase}/api/auth/okta`}>Okta</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
