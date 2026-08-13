import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';
  const path = title.toLowerCase().replace(/\s+/g, '-');

  return (
    <Card className="animate-fade-up max-w-2xl bg-white/90">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>
          This Vite shell provides the HTML5 layout and navigation. Full data views live on the
          Next.js portal:
        </p>
        <a
          className="inline-flex font-semibold text-primary underline-offset-4 hover:underline"
          href={`${apiBase}/${path === 'dashboard' ? 'dashboard' : path}`}
        >
          Open {title} on :3003 →
        </a>
      </CardContent>
    </Card>
  );
}
