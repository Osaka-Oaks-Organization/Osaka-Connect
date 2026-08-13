import Link from 'next/link';
import { getSession } from '@/lib/auth/server';
import { landingFor, path } from '@/routes/registry';

export const metadata = { title: 'Access denied · VeteransConnect' };

export default async function UnauthorizedPage() {
  const session = await getSession();
  const home = session ? landingFor(session.roles) : path('home');

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center gap-4 px-6">
      <p className="text-sm uppercase tracking-widest text-muted-foreground">403</p>
      <h1 className="text-2xl font-semibold">You don&apos;t have access to this page</h1>
      <p className="text-muted-foreground">
        {session
          ? `You're signed in as ${session.email}. This page needs a role your account doesn't have. Ask an administrator to add you to the right group, then sign out and back in.`
          : 'Sign in to continue.'}
      </p>
      <div className="flex gap-3">
        <Link
          href={home}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Go to your home page
        </Link>
        <Link href="/api/auth/logout" className="rounded-md border px-4 py-2 text-sm font-medium">
          Sign out
        </Link>
      </div>
    </main>
  );
}
