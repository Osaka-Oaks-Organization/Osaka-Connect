import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/routes';

export default function NotFound() {
  return (
    <AppShell>
      <div className="page" style={{ minHeight: '60vh' }}>
        <h1>Page not found</h1>
        <p className="page-lead muted">
          That route is missing or the dev server lost its route map. Try home,
          or restart with a higher file limit if you saw EMFILE errors.
        </p>
        <Button asChild>
          <Link href={ROUTES.home}>Back home</Link>
        </Button>
      </div>
    </AppShell>
  );
}
