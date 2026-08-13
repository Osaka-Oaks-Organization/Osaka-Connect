import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function HeroBanner({ name = 'Veteran' }: { name?: string }) {
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';

  return (
    <section
      className="portal-hero relative overflow-hidden border-b border-border/60"
      aria-labelledby="hero-heading"
    >
      <div
        className="absolute inset-0 bg-[linear-gradient(120deg,#0f1c2e_0%,#1a3352_55%,#243f5c_100%)]"
        aria-hidden
      />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 20%, rgba(196,163,90,0.45), transparent 45%)',
        }}
        aria-hidden
      />
      <div className="container relative animate-fade-up py-10 md:py-14">
        <Badge variant="accent" className="mb-3">
          VeteransConnect
        </Badge>
        <h2
          id="hero-heading"
          className="max-w-2xl font-display text-3xl font-bold tracking-tight text-white md:text-4xl"
        >
          Welcome back, {name}
        </h2>
        <p className="mt-3 max-w-xl text-base text-slate-200/90">
          Track claims, benefits, and VA services in one place — secure citizen and workforce
          sign-in through the main platform.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="accent">
            <a href={`${apiBase}/dashboard`}>Open full portal</a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10"
          >
            <a href={`${apiBase}/api/auth/login-gov`}>Continue with Login.gov</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
