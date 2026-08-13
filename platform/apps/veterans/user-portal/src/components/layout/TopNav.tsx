import { Menu, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

type TopNavProps = {
  onToggleSidebar: () => void;
  title?: string;
};

export function TopNav({ onToggleSidebar, title = 'Dashboard' }: TopNavProps) {
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';

  return (
    <header className="portal-header border-b border-border/70 bg-white/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label="Open navigation"
            onClick={onToggleSidebar}
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              User portal
            </p>
            <h1 className="font-display text-lg font-semibold leading-tight text-foreground">
              {title}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`${apiBase}/api/auth/login-gov`}>
              <LogIn className="mr-1.5 h-3.5 w-3.5" />
              Veteran login
            </a>
          </Button>
          <Button asChild variant="accent" size="sm">
            <a href={`${apiBase}/api/auth/okta`}>Okta login</a>
          </Button>
        </div>
      </div>
    </header>
  );
}
